import {
  generateKeyPairSync,
  createPrivateKey,
  createPublicKey,
  sign as edSign,
  verify as edVerify,
  type KeyObject,
} from "node:crypto";
import { db, cvsConfigTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "../logger";

/**
 * Witness attestation keypair (Ed25519 / EdDSA).
 *
 * NOTE on custody: the CVS specification calls for HSM key custody in
 * production deployments. This implementation uses software custody with the
 * private key stored in the witness's own database, isolated from any
 * observed system. Swap this module for an HSM/KMS-backed signer for
 * production-grade custody.
 */

let privateKey: KeyObject | null = null;
let publicKeyHex = "";

const PRIV_KEY = "attestation_private_key_pkcs8_hex";
const PUB_KEY = "attestation_public_key_spki_hex";

async function getConfig(key: string): Promise<string | null> {
  const rows = await db
    .select()
    .from(cvsConfigTable)
    .where(eq(cvsConfigTable.key, key));
  return rows[0]?.value ?? null;
}

export async function setConfig(key: string, value: string): Promise<void> {
  await db
    .insert(cvsConfigTable)
    .values({ key, value })
    .onConflictDoNothing({ target: cvsConfigTable.key });
}

export async function readConfig(key: string): Promise<string | null> {
  return getConfig(key);
}

const KEY_INIT_LOCK = 512_514;

export async function initKeys(): Promise<void> {
  // Atomic keypair initialization under an advisory lock: concurrent fresh
  // starts must never persist mismatched private/public halves.
  const { privHex, pubHex } = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${KEY_INIT_LOCK})`);
    const rows = await tx.select().from(cvsConfigTable);
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    let priv = byKey.get(PRIV_KEY);
    let pub = byKey.get(PUB_KEY);
    if (!priv || !pub) {
      const pair = generateKeyPairSync("ed25519");
      priv = (
        pair.privateKey.export({ type: "pkcs8", format: "der" }) as Buffer
      ).toString("hex");
      pub = (
        pair.publicKey.export({ type: "spki", format: "der" }) as Buffer
      ).toString("hex");
      await tx
        .insert(cvsConfigTable)
        .values([
          { key: PRIV_KEY, value: priv },
          { key: PUB_KEY, value: pub },
        ]);
      logger.info("Generated new Ed25519 witness attestation keypair");
    }
    return { privHex: priv, pubHex: pub };
  });
  privateKey = createPrivateKey({
    key: Buffer.from(privHex, "hex"),
    type: "pkcs8",
    format: "der",
  });
  publicKeyHex = pubHex;
}

export function getPublicKeyHex(): string {
  if (!publicKeyHex) throw new Error("CVS keys not initialized");
  return `ed25519:${publicKeyHex}`;
}

/** Sign an evidence_object_id (hex string). Returns hex signature. */
export function attest(evidenceObjectIdHex: string): string {
  if (!privateKey) throw new Error("CVS keys not initialized");
  const sig = edSign(null, Buffer.from(evidenceObjectIdHex, "utf8"), privateKey);
  return `ed25519:${sig.toString("hex")}`;
}

/** Verify an attestation against any provided public key. */
export function verifyAttestation(
  evidenceObjectIdHex: string,
  attestation: string,
  publicKey: string,
): boolean {
  try {
    const sigHex = attestation.replace(/^ed25519:/, "");
    const pubHex = publicKey.replace(/^ed25519:/, "");
    const pub = createPublicKey({
      key: Buffer.from(pubHex, "hex"),
      type: "spki",
      format: "der",
    });
    return edVerify(
      null,
      Buffer.from(evidenceObjectIdHex, "utf8"),
      pub,
      Buffer.from(sigHex, "hex"),
    );
  } catch {
    return false;
  }
}
