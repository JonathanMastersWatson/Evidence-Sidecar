import { Client, Wallet, type SubmittableTransaction } from "xrpl";
import { logger } from "../logger";
import { readConfig, setConfig } from "./keys";
import { buildAnchorMemos, parseAnchorMemos, type AnchorMemo } from "./anchor-memo";

/**
 * Settlement layer: anchors Merkle batch roots to the XRP Ledger.
 *
 * Network defaults to the XRPL testnet (free faucet funding, real public
 * consensus ledger, independently queryable by anyone). Set
 * XRPL_NETWORK=mainnet and provide XRPL_WALLET_SEED to anchor on mainnet.
 *
 * Fail-open: anchoring failures never affect witnessing. Batches remain
 * `pending` and are retried on the next batch cycle.
 */

const NETWORK = process.env["XRPL_NETWORK"] ?? "testnet";
const ENDPOINTS: Record<string, string> = {
  testnet: "wss://s.altnet.rippletest.net:51233",
  mainnet: "wss://xrplcluster.com",
};
const EXPLORERS: Record<string, string> = {
  testnet: "https://testnet.xrpl.org/transactions/",
  mainnet: "https://livenet.xrpl.org/transactions/",
};

const WALLET_SEED_KEY = "xrpl_wallet_seed";
const RIPPLE_EPOCH_OFFSET = 946_684_800; // seconds between 1970 and 2000

let wallet: Wallet | null = null;
let walletAddress: string | null = null;
let anchoringEnabled = false;

function endpoint(): string {
  return ENDPOINTS[NETWORK] ?? ENDPOINTS["testnet"]!;
}

export function settlementInfo() {
  return {
    ledger: "xrpl",
    network: NETWORK,
    anchoring_enabled: anchoringEnabled,
    wallet_address: walletAddress,
  };
}

let healthCache: { until: number; value: Record<string, unknown> } | null = null;
export async function walletHealth(): Promise<Record<string, unknown>> {
  if (healthCache && healthCache.until > Date.now()) return healthCache.value;
  const common = { ...settlementInfo(), as_of: new Date().toISOString(), runway_basis: "Current ledger fee, one anchor per 30 seconds; estimate, not a guarantee" };
  let value: Record<string, unknown>;
  try {
    if (!walletAddress) throw new Error("Settlement wallet not initialized");
    value = await withClient(async client => {
      const [account, server, fees] = await Promise.all([
        client.request({ command: "account_info", account: walletAddress!, ledger_index: "validated" }),
        client.request({ command: "server_info" }), client.request({ command: "fee" }),
      ]);
      const a = account.result.account_data;
      const ledger = server.result.info.validated_ledger!;
      const balance = Number(a.Balance) / 1e6;
      const reserve = Number(ledger.reserve_base_xrp) + Number(ledger.reserve_inc_xrp) * a.OwnerCount;
      const fee = Number(fees.result.drops.open_ledger_fee) / 1e6;
      if (![balance, reserve, fee].every(Number.isFinite) || fee <= 0) throw new Error("Ledger fee/reserve unavailable");
      const spendable = Math.max(0, balance - reserve), anchors = Math.floor(spendable / fee);
      return { ...common, state: "available", balance_xrp: balance, reserve_xrp: reserve, spendable_xrp: spendable,
        fee_xrp: fee, estimated_anchors_remaining: anchors, estimated_days_remaining: anchors / 2880,
        anchor_health: !anchoringEnabled ? "disabled" : anchors < 100 ? "low_balance" : "funded" };
    });
  } catch {
    value = { ...common, state: "unavailable", balance_xrp: null, estimated_days_remaining: null,
      anchor_health: "unavailable", error: "Ledger balance or fee unavailable; witnessing continues" };
  }
  healthCache = { until: Date.now() + 60000, value };
  return value;
}

export function explorerUrl(txId: string): string {
  return `${EXPLORERS[NETWORK] ?? EXPLORERS["testnet"]!}${txId}`;
}

async function withClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client(endpoint(), { connectionTimeout: 15_000 });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.disconnect();
  }
}

export async function initSettlement(): Promise<void> {
  try {
    const envSeed = process.env["XRPL_WALLET_SEED"];

    if (NETWORK === "mainnet") {
      // Mainnet requires an explicit env-supplied seed — never fall back to a
      // persisted testnet faucet wallet, which would anchor to the wrong chain.
      if (!envSeed) {
        logger.warn(
          "XRPL mainnet anchoring requires XRPL_WALLET_SEED — set this secret to a funded mainnet wallet seed. Anchoring disabled until the seed is provided.",
        );
        anchoringEnabled = false;
        return;
      }
      wallet = Wallet.fromSeed(envSeed);
    } else {
      // Testnet: prefer env seed, then persisted faucet seed, then fund fresh.
      const seed = envSeed ?? (await readConfig(WALLET_SEED_KEY));
      if (seed) {
        wallet = Wallet.fromSeed(seed);
      } else {
        // Fund a fresh wallet from the testnet faucet.
        wallet = await withClient(async (client) => {
          const funded = await client.fundWallet();
          return funded.wallet;
        });
        await setConfig(WALLET_SEED_KEY, wallet.seed!);
        const persisted = await readConfig(WALLET_SEED_KEY);
        if (persisted && persisted !== wallet.seed) {
          wallet = Wallet.fromSeed(persisted);
        }
      }
    }
    walletAddress = wallet.classicAddress;
    anchoringEnabled = true;
    logger.info(
      { network: NETWORK, address: walletAddress },
      "XRPL settlement layer ready",
    );
  } catch (err) {
    anchoringEnabled = false;
    logger.warn(
      { err },
      "XRPL settlement unavailable - batches will remain pending and be retried (fail-open)",
    );
  }
}

export interface AnchorResult {
  txId: string;
  ledgerTimestamp: Date;
}

/**
 * Anchor a Merkle root (hex) and its leaf count to XRPL as AccountSet
 * transaction memos. Memos[0] carries the root as `sha256:<hex>`; Memos[1]
 * carries the batch's leaf count as decimal text (see anchor-memo.ts). The
 * ledger close time is the neutral public timestamp.
 */
export async function anchorRoot(
  merkleRootHex: string,
  leafCount: number,
): Promise<AnchorResult> {
  if (!wallet) throw new Error("settlement wallet not initialized");
  const memos = buildAnchorMemos(merkleRootHex, leafCount);
  return withClient(async (client) => {
    const tx: SubmittableTransaction = {
      TransactionType: "AccountSet",
      Account: wallet!.classicAddress,
      Memos: memos,
    };
    const result = await client.submitAndWait(tx, {
      autofill: true,
      wallet: wallet!,
    });
    const meta = result.result.meta;
    if (
      typeof meta === "object" &&
      meta !== null &&
      "TransactionResult" in meta &&
      meta.TransactionResult !== "tesSUCCESS"
    ) {
      throw new Error(`XRPL anchor failed: ${meta.TransactionResult}`);
    }
    const closeTime =
      (result.result as { close_time_iso?: string }).close_time_iso ?? null;
    const rippleDate = (result.result.tx_json as { date?: number }).date;
    const ledgerTimestamp = closeTime
      ? new Date(closeTime)
      : rippleDate !== undefined
        ? new Date((rippleDate + RIPPLE_EPOCH_OFFSET) * 1000)
        : new Date();
    return { txId: result.result.hash, ledgerTimestamp };
  });
}

export interface LedgerAnchorLookup {
  found: boolean;
  validated: boolean;
  anchoredRoot: string | null;
  /**
   * Leaf count read from the `cvs/leaf-count` memo. null when the anchor
   * carries no such memo (every anchor made before the memo was introduced).
   */
  anchoredLeafCount: number | null;
  ledgerTimestamp: Date | null;
}

/** Independently query the public ledger for an anchor transaction. */
export async function lookupAnchorTx(txId: string): Promise<LedgerAnchorLookup> {
  return withClient(async (client) => {
    const res = await client.request({
      command: "tx",
      transaction: txId,
    });
    const txJson = res.result.tx_json as {
      Memos?: AnchorMemo[];
      date?: number;
    };
    const { anchoredRoot, anchoredLeafCount } = parseAnchorMemos(txJson.Memos);
    const closeTime =
      (res.result as { close_time_iso?: string }).close_time_iso ?? null;
    const ledgerTimestamp = closeTime
      ? new Date(closeTime)
      : txJson.date !== undefined
        ? new Date((txJson.date + RIPPLE_EPOCH_OFFSET) * 1000)
        : null;
    return {
      found: true,
      validated: res.result.validated ?? false,
      anchoredRoot,
      anchoredLeafCount,
      ledgerTimestamp,
    };
  });
}
