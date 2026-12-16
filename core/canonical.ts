import { createHash } from "node:crypto";

/**
 * Canonical serialization per CVS Interoperability rules:
 * - deterministic (lexicographically sorted) key ordering
 * - optional fields omitted entirely (null/undefined dropped)
 * - stable output for identical content
 */
export function canonicalSerialize(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map((v) => sortValue(v) ?? null);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = sortValue((value as Record<string, unknown>)[key]);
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
