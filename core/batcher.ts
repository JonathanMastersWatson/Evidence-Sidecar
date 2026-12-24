import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, evidenceObjectsTable, anchorBatchesTable } from "@workspace/db";
import { merkleRoot } from "./merkle";
import { anchorRoot, settlementInfo } from "./settlement";
import { logger } from "../logger";

export const BATCH_INTERVAL_SECONDS = Number(
  process.env["CVS_BATCH_INTERVAL_SECONDS"] ?? "30",
);

const BATCH_LOCK_KEY = 512_513;
let timer: NodeJS.Timeout | null = null;
let running = false;

export function startBatcher(): void {
  if (timer) return;
  timer = setInterval(() => {
    void runBatchCycle();
  }, BATCH_INTERVAL_SECONDS * 1000);
  timer.unref();
  logger.info(
    { intervalSeconds: BATCH_INTERVAL_SECONDS },
    "CVS Merkle batcher started",
  );
}

export async function runBatchCycle(): Promise<void> {
  if (running) return;
  running = true;
  try {
    await formBatch();
    await retryPendingAnchors();
  } catch (err) {
    logger.error({ err }, "CVS batch cycle error (fail-open, will retry)");
  } finally {
    running = false;
  }
}

async function formBatch(): Promise<void> {
  const settlement = settlementInfo();
  const batch = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${BATCH_LOCK_KEY})`);
    const unbatched = await tx
      .select({
        sequence: evidenceObjectsTable.sequence,
        evidenceObjectId: evidenceObjectsTable.evidenceObjectId,
      })
      .from(evidenceObjectsTable)
      .where(isNull(evidenceObjectsTable.batchId))
      .orderBy(asc(evidenceObjectsTable.sequence));
    if (unbatched.length === 0) return null;

    const batchId = `batch_${randomUUID()}`;
    const root = merkleRoot(unbatched.map((r) => r.evidenceObjectId));

    await tx.insert(anchorBatchesTable).values({
      batchId,
      merkleRoot: root,
      leafCount: unbatched.length,
      firstSequence: unbatched[0]!.sequence,
      lastSequence: unbatched[unbatched.length - 1]!.sequence,
      ledger: settlement.ledger,
      network: settlement.network,
      anchorStatus: "pending",
    });
    await tx
      .update(evidenceObjectsTable)
      .set({ batchId })
      .where(
        inArray(
          evidenceObjectsTable.sequence,
          unbatched.map((r) => r.sequence),
        ),
      );
    return { batchId, root, count: unbatched.length };
  });

  if (!batch) return;
  logger.info(
    { batchId: batch.batchId, leaves: batch.count, merkleRoot: batch.root },
    "Formed CVS Merkle batch",
  );
  await anchorBatch(batch.batchId, batch.root, batch.count);
}

// leafCount is the batch's stored leaf_count. The first attempt and every
// retry anchor the same count alongside the same root.
async function anchorBatch(
  batchId: string,
  root: string,
  leafCount: number,
): Promise<void> {
  if (!settlementInfo().anchoring_enabled) return;
  try {
    const { txId, ledgerTimestamp } = await anchorRoot(root, leafCount);
    await db
      .update(anchorBatchesTable)
      .set({
        anchorTxId: txId,
        ledgerTimestamp,
        anchorStatus: "anchored",
        anchorError: null,
      })
      .where(eq(anchorBatchesTable.batchId, batchId));
    logger.info({ batchId, txId }, "Anchored CVS batch to XRPL");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(anchorBatchesTable)
      .set({ anchorStatus: "pending", anchorError: message })
      .where(eq(anchorBatchesTable.batchId, batchId));
    logger.warn({ batchId, err }, "Anchor attempt failed - will retry");
  }
}

async function retryPendingAnchors(): Promise<void> {
  if (!settlementInfo().anchoring_enabled) return;
  const pending = await db
    .select()
    .from(anchorBatchesTable)
    .where(
      and(
        eq(anchorBatchesTable.anchorStatus, "pending"),
        isNull(anchorBatchesTable.anchorTxId),
      ),
    )
    .orderBy(asc(anchorBatchesTable.id))
    .limit(5);
  for (const batch of pending) {
    await anchorBatch(batch.batchId, batch.merkleRoot, batch.leafCount);
  }
}
