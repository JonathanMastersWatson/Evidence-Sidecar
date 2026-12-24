import {
  CANONICAL_PROFILE,
  canonicalSerialize,
  canonicalSerializeLegacy,
  sha256Hex,
} from "./canonical";

/**
 * Evidence Object ID construction. Dependency-free (canonical.ts only) so it
 * can be tested and reused without a database.
 *
 * This is the ONLY construction of the signed payload. The witness path
 * (chain.ts, witnessInternal) and recompute (chain.ts,
 * recomputeEvidenceObjectId) both call computeEvidenceObjectId, so the two
 * cannot drift apart.
 *
 * The rule is selected by the descriptor's own descriptor_version, which is
 * part of the stored and signed content:
 *
 *   "1.0"  four fields, pre-profile serializer. Objects issued before the
 *          canonical profile was named. They stay under their original rule
 *          and recompute to the IDs they were issued with.
 *   "1.1"  five fields: the same four plus canonical_profile, serialized
 *          under that profile ("cvs-canonical-1").
 *
 * Any other version is refused. Recompute never guesses a rule.
 */

export interface EventDescriptor {
  descriptor_version: string;
  source_system_id: string;
  event_type: string;
  observed_timestamp: string;
  origin_timestamp?: string | null;
  stream_id?: string | null;
  correlation_id?: string | null;
  metadata?: Record<string, any>;
}

export const DESCRIPTOR_VERSION_PRE_PROFILE = "1.0";
export const CURRENT_DESCRIPTOR_VERSION = "1.1";

export class UnsupportedDescriptorVersionError extends Error {
  constructor(version: unknown) {
    super(
      `Unsupported descriptor_version ${JSON.stringify(version)}: ` +
        `evidence_object_id can only be computed for "1.0" or "1.1"`,
    );
    this.name = "UnsupportedDescriptorVersionError";
  }
}

/**
 * The exact string whose SHA-256 is the evidence_object_id (the value the
 * witness attestation signs).
 */
export function evidenceObjectIdPreimage(
  observationTimestamp: string,
  descriptor: EventDescriptor,
  evidenceHash: string,
  chainReference: string | null,
): string {
  switch (descriptor.descriptor_version) {
    case DESCRIPTOR_VERSION_PRE_PROFILE:
      return canonicalSerializeLegacy({
        observation_timestamp: observationTimestamp,
        event_descriptor: descriptor,
        evidence_hash: evidenceHash,
        chain_reference: chainReference,
      });
    case CURRENT_DESCRIPTOR_VERSION:
      return canonicalSerialize({
        observation_timestamp: observationTimestamp,
        event_descriptor: descriptor,
        evidence_hash: evidenceHash,
        chain_reference: chainReference,
        canonical_profile: CANONICAL_PROFILE,
      });
    default:
      throw new UnsupportedDescriptorVersionError(
        descriptor.descriptor_version,
      );
  }
}

export function computeEvidenceObjectId(
  observationTimestamp: string,
  descriptor: EventDescriptor,
  evidenceHash: string,
  chainReference: string | null,
): string {
  return sha256Hex(
    evidenceObjectIdPreimage(
      observationTimestamp,
      descriptor,
      evidenceHash,
      chainReference,
    ),
  );
}
