import { db, anchorBatchesTable, type EvidenceObjectRow } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getPublicKeyHex, verifyAttestation } from "./keys";
import { recomputeEvidenceObjectId, type EventDescriptor } from "./chain";
import { settlementInfo } from "./settlement";

export function discloseEvidence(row: EvidenceObjectRow) {
  return {
    evidence_object_id: row.evidenceObjectId,
    observation_timestamp: row.observationTimestamp.toISOString(),
    event_descriptor: row.eventDescriptor as EventDescriptor,
    evidence_hash: row.evidenceHash,
    chain_reference: row.chainReference,
    witness_attestation: row.witnessAttestation,
    sequence: row.sequence,
    batch_id: row.batchId,
  };
}

export async function actionRecord(row: EvidenceObjectRow) {
  const descriptor = row.eventDescriptor as EventDescriptor;
  const batch = row.batchId
    ? (await db.select().from(anchorBatchesTable).where(eq(anchorBatchesTable.batchId, row.batchId)))[0]
    : undefined;
  return {
    state: "witnessed" as const,
    receipt: {
      correlation_id: row.correlationId,
      evidence_object_id: row.evidenceObjectId,
      payload_hash: row.evidenceHash,
      chain_position: row.sequence,
      chain_reference: row.chainReference,
      signature: row.witnessAttestation,
      attestation_public_key: getPublicKeyHex(),
      observation_timestamp: row.observationTimestamp.toISOString(),
      surface_id: descriptor.metadata?.surface_id ?? null,
      event_class: row.eventType,
      anchor: {
        state: batch?.anchorStatus === "anchored" && batch.anchorTxId ? "anchored" : "pending",
        network: settlementInfo().network,
        transaction_id: batch?.anchorStatus === "anchored" ? batch.anchorTxId : null,
      },
    },
    evidence_object: discloseEvidence(row),
  };
}

export function verifyStoredChain(rows: EvidenceObjectRow[]) {
  const breaks: { sequence: number; evidence_object_id: string; reason: string }[] = [];
  let previous: string | null = null;
  let sequence = 0;
  for (const row of rows) {
    const fail = (reason: string) => breaks.push({
      sequence: row.sequence, evidence_object_id: row.evidenceObjectId, reason,
    });
    const descriptor = row.eventDescriptor as EventDescriptor;
    if (row.sequence <= sequence) fail("Chain position is not strictly increasing");
    if (row.chainReference !== previous) fail("Chain reference does not match preceding evidence object");
    if (row.observationTimestamp.toISOString() !== descriptor.observed_timestamp)
      fail("Stored observation timestamp differs from signed descriptor");
    if (row.sourceSystemId !== descriptor.source_system_id || row.eventType !== descriptor.event_type ||
      row.correlationId !== descriptor.correlation_id) fail("Stored index fields differ from signed descriptor");
    if (recomputeEvidenceObjectId(row.observationTimestamp.toISOString(), descriptor, row.evidenceHash, row.chainReference) !== row.evidenceObjectId)
      fail("Evidence hash mismatch: stored content was altered");
    if (!verifyAttestation(row.evidenceObjectId, row.witnessAttestation, getPublicKeyHex()))
      fail("Ed25519 signature verification failed");
    previous = row.evidenceObjectId;
    sequence = row.sequence;
  }
  return {
    status: breaks.length ? "INVALID" as const : "VALID" as const,
    objects_checked: rows.length, breaks, attestation_public_key: getPublicKeyHex(),
  };
}
