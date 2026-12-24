import { createHash } from "node:crypto";

/**
 * Canonical serialization, profile "cvs-canonical-1":
 * - deterministic (lexicographically sorted) key ordering at every level
 * - optional fields omitted entirely (null/undefined object members dropped;
 *   null/undefined array elements kept as null so positions are preserved)
 * - every own enumerable string key is serialized, including "__proto__"
 * - stable output for identical content
 *
 * The profile is specified in evidence-spec/CANONICALIZATION.md. Evidence
 * Objects with descriptor_version "1.1" name it in their signed payload
 * (see evidence-id.ts).
 */
export const CANONICAL_PROFILE = "cvs-canonical-1";

export function canonicalSerialize(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map((v) => sortValue(v) ?? null);
  if (typeof value === "object") {
    // Null-prototype copy: on a plain {} the assignment out["__proto__"] = v
    // is swallowed by the prototype setter, so a payload carrying an own
    // "__proto__" key would serialize as if the key were absent.
    const out: Record<string, unknown> = Object.create(null);
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = sortValue((value as Record<string, unknown>)[key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  return value;
}

/**
 * Pre-profile serializer, kept ONLY so Evidence Objects issued with
 * descriptor_version "1.0" recompute to the IDs they were issued with.
 *
 * It is the serializer as it stood before cvs-canonical-1 was named: the
 * sorted copy is a plain {}, so an own "__proto__" key is silently dropped.
 * That behaviour is a known defect and is preserved here deliberately; no
 * issued receipt is recomputed under a different rule. Do not use this for
 * anything new.
 */
export function canonicalSerializeLegacy(value: unknown): string {
  return JSON.stringify(sortValueLegacy(value));
}

function sortValueLegacy(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map((v) => sortValueLegacy(v) ?? null);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = sortValueLegacy((value as Record<string, unknown>)[key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  return value;
}

export function sha256Hex(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Hash arbitrary content into the `sha256:<hex>` format. */
export function hashPayload(payload: unknown): string {
  return `sha256:${sha256Hex(canonicalSerialize(payload))}`;
}

export const HASH_PREFIX_RE = /^(sha256|sha3-256):[a-f0-9]{64}$/;
