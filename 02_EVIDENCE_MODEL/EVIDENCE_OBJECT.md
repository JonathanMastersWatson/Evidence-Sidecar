# Evidence Object

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

This document defines the canonical **Evidence Object** within the
Cryptographic Verification Sidecar (CVS) specification.

The canonical CVS specification is defined by:

- `BUILDER/CVS_ARCHITECTURE_v3_5.md`
- `BUILDER/CVS_IMPLEMENTATION_v2_10.md`

If conflict exists, the canonical specification governs.

The Evidence Object is the minimal, structured representation of what occurred,
when it occurred, and how it can be independently verified.

It contains no payload data and confers no authority.

---

## Purpose of the Evidence Object

The Evidence Object exists to:

- represent observed events in a verifiable form,
- preserve temporal ordering,
- enable detection of omission or tampering,
- support selective disclosure.

It does not exist to:

- store content,
- encode business logic,
- convey interpretation,
- assert correctness or legitimacy.

---

## Core Properties

Every CVS-Conforming Evidence Object MUST satisfy the following properties:

1. **Immutability**  
   Once finalized, the object MUST NOT be altered without detection.

2. **Minimality**  
   It contains only what is necessary to prove existence, order, and integrity.

3. **Independence**  
   It can be verified without access to the originating system.

4. **Composability**  
   It may be chained, aggregated, or batched with other objects.

5. **Non-Authoritative**  
   It records observable facts without asserting correctness or legality.

---

## Required Fields

Each Evidence Object MUST contain, at minimum, the following fields:

### 1. Evidence Identifier

A unique identifier derived from the object’s canonicalized content.

This identifier MUST:

- be deterministic,
- be collision-resistant,
- be reproducible by independent verifiers.

---

### 2. Observation Timestamp

A timestamp indicating when the event was observed by the sidecar.

It MUST:

- be sourced from a synchronized clock,
- be expressed in a standard format,
- be monotonic within a chain.

Clock source and precision SHOULD be disclosed.

---

### 3. Event Descriptor

A concise descriptor of the observed event.

This MAY include:

- event type,
- source system identifier,
- stream or channel identifier,
- protocol-level metadata.

Descriptors MUST NOT contain payload data.

---

### 4. Evidence Hash

A cryptographic hash representing the observed event or segment.

The hashing strategy MUST:

- be disclosed,
- be deterministic,
- permit independent recomputation.

Full payloads MUST NOT be embedded in the Evidence Object.

---

### 5. Chain Reference

A reference to the preceding Evidence Object in the sequence.

This creates a tamper-evident chain.

Missing references MUST result in detectable gaps.

---

### 6. Witness Attestation

A signature or attestation produced by the sidecar.

This attests only that:

- the event was observed,
- at the stated time,
- and recorded as described.

It does not attest to correctness, intent, or validity.

---

## Optional Fields

Optional fields MAY include:

- clock synchronization state,
- sidecar instance identifier,
- environment metadata,
- segmentation parameters,
- error indicators.

Optional fields MUST NOT alter canonical evidence semantics.

---

## Evidence Object Lifecycle

1. **Observation**  
   The sidecar observes an event or segment.

2. **Construction**  
   The Evidence Object is assembled from observed data.

3. **Chaining**  
   The object is linked to prior evidence.

4. **Attestation**  
   The sidecar signs or attests to the object.

5. **Persistence**  
   The object is stored locally or remotely.

6. **Aggregation**  
   Objects may be batched for settlement anchoring.

---

## Absence and Gaps

Evidence Objects MUST support explicit representation of absence.

If observation fails or is interrupted:

- a gap MUST be detectable,
- continuity MUST NOT be silently assumed,
- downstream verifiers MUST be able to identify missing segments.

Absence is itself evidence.

---

## Verification

An independent verifier MUST be able to:

- recompute hashes,
- validate signatures,
- confirm chain integrity,
- detect omissions.

Verification MUST NOT require privileged access to the originating system.

---

## Reference Implementation Binding

**Canonical source: `core/evidence-id.ts`** (construction of the
identifier) and `core/chain.ts` (appending to the chain). This section
describes that code and points at it; it does not replace it.

The reference implementation stores and discloses an Evidence Object
with the six required fields above, named `evidence_object_id`,
`observation_timestamp`, `event_descriptor`, `evidence_hash`,
`chain_reference` and `witness_attestation`.

### How the identifier is formed

`evidence_object_id` is the SHA-256 (lowercase hex) of the canonical
serialization of a payload object. The witness attestation signs that
identifier. Which payload, and which serialization, is selected by the
`descriptor_version` inside the object's own `event_descriptor`:

| `descriptor_version` | Payload fields | Serialization |
|---|---|---|
| `"1.0"` | `observation_timestamp`, `event_descriptor`, `evidence_hash`, `chain_reference` | The serializer as it stood before the profile was named |
| `"1.1"` | The same four, plus `canonical_profile` with the exact value `"cvs-canonical-1"` | `cvs-canonical-1` |

The profile is specified in `evidence-spec/CANONICALIZATION.md`
§ Profile `cvs-canonical-1`. Under it a `null` member is omitted, so
the payload of the first object in a chain has no `chain_reference`
key.

The same construction is used when an object is witnessed and when its
identifier is recomputed for verification. There is one construction,
not two.

### What `descriptor_version` `"1.1"` changes

From `"1.1"` the signed payload names the rule that serialized it.
Before, nothing in the signed content said that a `null` member and an
absent member hash the same; a verifier had to know it from elsewhere.

### What it means for objects already issued

- Objects issued with `descriptor_version` `"1.0"` are not changed,
  re-signed, re-identified or backfilled.
- A `"1.0"` object recomputes without `canonical_profile`, under its
  original rule, and reproduces the identifier it was issued with.
- A chain may hold `"1.0"` and `"1.1"` objects together. Each is
  verified under its own version. Links are by identifier and are
  unaffected.
- A verifier MUST select the rule from the stored `descriptor_version`
  and MUST NOT guess. The reference implementation refuses any version
  other than `"1.0"` or `"1.1"`.

---

## Scope Limitation

The Evidence Object:

- does not prove correctness,
- does not establish intent,
- does not guarantee regulatory compliance,
- does not replace legal review.

It preserves integrity and detectability only.

---

## Summary

The Evidence Object is the atomic unit of verifiable integrity within CVS.

It is intentionally minimal, independently verifiable, and non-authoritative.

Everything else builds upon it.
