/**
 * Tests for the Evidence Object ID construction (evidence-id.ts).
 * Run command: see canonical.test.ts.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sha256Hex } from "./canonical";
import {
  computeEvidenceObjectId,
  CURRENT_DESCRIPTOR_VERSION,
  evidenceObjectIdPreimage,
  UnsupportedDescriptorVersionError,
  type EventDescriptor,
} from "./evidence-id";

const TS = "2026-12-01T12:00:00.000Z";
const EVIDENCE_HASH = `sha256:${sha256Hex("fixture-payload-0001")}`;
const PREVIOUS_ID = "ab".repeat(32);

function descriptor(
  version: string,
  metadata: Record<string, unknown>,
): EventDescriptor {
  return {
    descriptor_version: version,
    source_system_id: "checkout-api",
    event_type: "payment.authorized",
    observed_timestamp: TS,
    origin_timestamp: null,
    stream_id: null,
    correlation_id: "corr_fixture_0001",
    metadata,
  };
}

// IDs produced for these exact 1.0 objects by the code as it stood at main
// e1c7502e, before any of these changes. They must never move.
const ISSUED_1_0 = {
  genesis: "ec328dd9f237dbb863e29abcbc40e4117dd5b7861f7ef90d3348b8ab623c255d",
  linked: "d69e768bc4beb6ab6ff5db7e56373b595d05ab37408e656b14826276fb038c40",
  protoInMetadata:
    "ec328dd9f237dbb863e29abcbc40e4117dd5b7861f7ef90d3348b8ab623c255d",
};

test("current descriptor version is 1.1", () => {
  assert.equal(CURRENT_DESCRIPTOR_VERSION, "1.1");
});

test("1.0: a stored object recomputes to its original ID, without canonical_profile", () => {
  const d = descriptor("1.0", { amount: 100, approved_by: null });
  assert.equal(
    computeEvidenceObjectId(TS, d, EVIDENCE_HASH, null),
    ISSUED_1_0.genesis,
  );
  assert.equal(
    computeEvidenceObjectId(TS, d, EVIDENCE_HASH, PREVIOUS_ID),
    ISSUED_1_0.linked,
  );
  const preimage = JSON.parse(
    evidenceObjectIdPreimage(TS, d, EVIDENCE_HASH, PREVIOUS_ID),
  );
  assert.deepEqual(Object.keys(preimage).sort(), [
    "chain_reference",
    "event_descriptor",
    "evidence_hash",
    "observation_timestamp",
  ]);
});

test("1.0: an object carrying an own __proto__ key in metadata still recomputes to its original ID", () => {
  const metadata = JSON.parse('{"amount":100,"__proto__":"anything"}');
  assert.ok(Object.hasOwn(metadata, "__proto__"));
  const d = descriptor("1.0", metadata);
  assert.equal(
    computeEvidenceObjectId(TS, d, EVIDENCE_HASH, null),
    ISSUED_1_0.protoInMetadata,
  );
});

test("1.1: the signed payload carries canonical_profile cvs-canonical-1 as a fifth field", () => {
  const d = descriptor("1.1", { amount: 100 });
  const text = evidenceObjectIdPreimage(TS, d, EVIDENCE_HASH, PREVIOUS_ID);
  const preimage = JSON.parse(text);
  assert.deepEqual(Object.keys(preimage), [
    "canonical_profile",
    "chain_reference",
    "event_descriptor",
    "evidence_hash",
    "observation_timestamp",
  ]);
  assert.equal(preimage.canonical_profile, "cvs-canonical-1");
  assert.equal(preimage.event_descriptor.descriptor_version, "1.1");
  assert.equal(
    computeEvidenceObjectId(TS, d, EVIDENCE_HASH, PREVIOUS_ID),
    sha256Hex(text),
  );
});

test("1.1: recompute is deterministic and differs from the 1.0 ID of the same content", () => {
  const d11 = descriptor("1.1", { amount: 100 });
  const a = computeEvidenceObjectId(TS, d11, EVIDENCE_HASH, null);
  const b = computeEvidenceObjectId(
    TS,
    JSON.parse(JSON.stringify(d11)),
    EVIDENCE_HASH,
    null,
  );
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(
    a,
    computeEvidenceObjectId(
      TS,
      descriptor("1.0", { amount: 100 }),
      EVIDENCE_HASH,
      null,
    ),
  );
});

test("1.1: the null pair hashes the same, under a profile the signed payload names", () => {
  const plain = descriptor("1.1", { amount: 100 });
  const withNull = descriptor("1.1", { amount: 100, approved_by: null });
  // Same ID: under cvs-canonical-1 a null member and an absent member are
  // the same content. That is the profile's rule, by design...
  assert.equal(
    computeEvidenceObjectId(TS, plain, EVIDENCE_HASH, null),
    computeEvidenceObjectId(TS, withNull, EVIDENCE_HASH, null),
  );
  // ...and the rule is now named inside what the attestation signs.
  for (const d of [plain, withNull]) {
    const preimage = JSON.parse(
      evidenceObjectIdPreimage(TS, d, EVIDENCE_HASH, null),
    );
    assert.equal(preimage.canonical_profile, "cvs-canonical-1");
  }
});

test("1.1: an own __proto__ key in metadata changes the ID", () => {
  const withProto = descriptor(
    "1.1",
    JSON.parse('{"amount":100,"__proto__":"anything"}'),
  );
  const without = descriptor("1.1", { amount: 100 });
  assert.notEqual(
    computeEvidenceObjectId(TS, withProto, EVIDENCE_HASH, null),
    computeEvidenceObjectId(TS, without, EVIDENCE_HASH, null),
  );
});

test("unknown descriptor versions fail loudly", () => {
  for (const version of ["2.0", "1", "1.10", "", "1.1 "]) {
    assert.throws(
      () =>
        computeEvidenceObjectId(
          TS,
          descriptor(version, {}),
          EVIDENCE_HASH,
          null,
        ),
      UnsupportedDescriptorVersionError,
      `version ${JSON.stringify(version)} must be refused`,
    );
  }
  const missing = { ...descriptor("1.1", {}) } as Record<string, unknown>;
  delete missing["descriptor_version"];
  assert.throws(
    () =>
      computeEvidenceObjectId(
        TS,
        missing as unknown as EventDescriptor,
        EVIDENCE_HASH,
        null,
      ),
    UnsupportedDescriptorVersionError,
  );
});

test("chain.ts builds the ID only through computeEvidenceObjectId (witness path and recompute)", () => {
  // chain.ts needs a database to import, so this guards the wiring by source:
  // no second construction of the signed payload may exist beside
  // evidence-id.ts.
  const src = readFileSync(new URL("./chain.ts", import.meta.url), "utf8");
  assert.equal(src.match(/\bcomputeEvidenceObjectId\(/g)?.length, 2);
  assert.ok(!src.includes("canonicalSerialize"));
  assert.ok(!src.includes("sha256Hex"));
  assert.ok(src.includes("descriptor_version: CURRENT_DESCRIPTOR_VERSION"));
});
