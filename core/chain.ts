import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, evidenceObjectsTable, type EvidenceObjectRow } from "@workspace/db";
import { attest } from "./keys";
import {
  computeEvidenceObjectId,
  CURRENT_DESCRIPTOR_VERSION,
  type EventDescriptor,
} from "./evidence-id";

export type { EventDescriptor } from "./evidence-id";

export interface WitnessInput {
  sourceSystemId: string;
  eventType: string;
  evidenceHash: string;
  correlationId?: string | undefined;
  streamId?: string | undefined;
  originTimestamp?: string | undefined;
  metadata?: Record<string, any> | undefined;
  /**
   * Return the existing Evidence Object when source_system_id, event_type, and
   * correlation_id already match. The chain advisory lock makes this atomic.
   */
  idempotent?: boolean | undefined;
  /**
   * Abort the append if the latest matching non-CVS event changed before the
   * chain lock was acquired. Used by DOS detection to close the read/write race.
   */
  latestEventGuard?:
    | {
        sourceSystemId: string;
        expectedEventTypes: string[];
        evidenceObjectId: string | null;
      }
    | undefined;
}

const CHAIN_LOCK_KEY = 512_512;

export class WitnessPreconditionFailedError extends Error {
  constructor() {
    super("Latest matching event changed before Evidence Object append");
    this.name = "WitnessPreconditionFailedError";
  }
}

export class ReservedCvsNamespaceError extends Error {
  constructor() {
    super("cvs.system and cvs.* are reserved for internal witness events");
    this.name = "ReservedCvsNamespaceError";
  }
}

/**
 * Witness an event: construct a hash-chained, signed Evidence Object and
 * append it to the WORM store. Chain linearity is guaranteed with a
 * transaction-scoped Postgres advisory lock.
 */
export async function witness(input: WitnessInput): Promise<EvidenceObjectRow> {
  return witnessInternal(input, false);
}

/** Internal-only capability for trusted CVS lifecycle and attestation events. */
export async function witnessSystem(
  input: Omit<WitnessInput, "sourceSystemId">,
): Promise<EvidenceObjectRow> {
  if (!input.eventType.startsWith("cvs.")) {
    throw new ReservedCvsNamespaceError();
  }
  return witnessInternal(
    {
      ...input,
      sourceSystemId: "cvs.system",
      metadata: {
        ...input.metadata,
        cvs_provenance: "internal",
      },
    },
    true,
  );
}

async function witnessInternal(
  input: WitnessInput,
  allowSystemNamespace: boolean,
): Promise<EvidenceObjectRow> {
  if (
    !allowSystemNamespace &&
    (input.sourceSystemId === "cvs.system" ||
      input.eventType.startsWith("cvs."))
  ) {
    throw new ReservedCvsNamespaceError();
  }
  const correlationId = input.correlationId ?? `corr_${randomUUID()}`;

  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${CHAIN_LOCK_KEY})`);

    if (input.idempotent) {
      const existing = await tx
        .select()
        .from(evidenceObjectsTable)
        .where(
          and(
            eq(evidenceObjectsTable.sourceSystemId, input.sourceSystemId),
            eq(evidenceObjectsTable.eventType, input.eventType),
            eq(evidenceObjectsTable.correlationId, correlationId),
          ),
        )
        .limit(1);
      if (existing[0]) return existing[0];
    }

    if (input.latestEventGuard) {
      const guard = input.latestEventGuard;
      const conditions = [
        eq(evidenceObjectsTable.sourceSystemId, guard.sourceSystemId),
        sql`${evidenceObjectsTable.eventType} NOT LIKE 'cvs.%'`,
      ];
      if (guard.expectedEventTypes.length > 0) {
        conditions.push(
          inArray(evidenceObjectsTable.eventType, guard.expectedEventTypes),
        );
      }
      const latest = await tx
        .select({ evidenceObjectId: evidenceObjectsTable.evidenceObjectId })
        .from(evidenceObjectsTable)
        .where(and(...conditions))
        .orderBy(
          desc(evidenceObjectsTable.observationTimestamp),
          desc(evidenceObjectsTable.sequence),
        )
        .limit(1);
      if (
        (latest[0]?.evidenceObjectId ?? null) !== guard.evidenceObjectId
      ) {
        throw new WitnessPreconditionFailedError();
      }
    }

    // Timestamp only after acquiring the chain lock so observed time follows
    // append order even when multiple witness calls contend for the lock.
    const observationTimestamp = new Date();
    const descriptor: EventDescriptor = {
      descriptor_version: CURRENT_DESCRIPTOR_VERSION,
      source_system_id: input.sourceSystemId,
      event_type: input.eventType,
      observed_timestamp: observationTimestamp.toISOString(),
      origin_timestamp: input.originTimestamp ?? null,
      stream_id: input.streamId ?? null,
      correlation_id: correlationId,
      metadata: input.metadata ?? {},
    };

    const head = await tx
      .select({ id: evidenceObjectsTable.evidenceObjectId })
      .from(evidenceObjectsTable)
      .orderBy(sql`${evidenceObjectsTable.sequence} DESC`)
      .limit(1);
    const chainReference = head[0]?.id ?? null;

    // Single construction, shared with recomputeEvidenceObjectId below.
    const evidenceObjectId = computeEvidenceObjectId(
      descriptor.observed_timestamp,
      descriptor,
      input.evidenceHash,
      chainReference,
    );

    const witnessAttestation = attest(evidenceObjectId);

    const [row] = await tx
      .insert(evidenceObjectsTable)
      .values({
        evidenceObjectId,
        observationTimestamp,
        eventDescriptor: descriptor,
        sourceSystemId: input.sourceSystemId,
        eventType: input.eventType,
        correlationId,
        evidenceHash: input.evidenceHash,
        chainReference,
        witnessAttestation,
      })
      .returning();

    return row!;
  });
}

/**
 * Recompute an evidence_object_id from stored/disclosed content.
 *
 * Deterministic from the stored descriptor: a descriptor_version "1.0" object
 * recomputes under its original rule, a "1.1" object under cvs-canonical-1.
 * Any other version throws UnsupportedDescriptorVersionError. This is the
 * same construction the witness path uses (evidence-id.ts).
 */
export function recomputeEvidenceObjectId(
  observationTimestamp: string,
  descriptor: EventDescriptor,
  evidenceHash: string,
  chainReference: string | null,
): string {
  return computeEvidenceObjectId(
    observationTimestamp,
    descriptor,
    evidenceHash,
    chainReference,
  );
}
