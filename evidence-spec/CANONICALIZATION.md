# Canonicalization and Hashing Rules

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

## Purpose

Canonicalization ensures that the same Evidence Object always produces
the same hash across runtimes, languages, platforms, and validators.

Evidence that cannot be hashed reproducibly is not CVS-EBI conformant.

This document defines the serialization rules for this profile. Where
these rules depart from the canonical CVS serialization specification
(`CVS_ARCHITECTURE_v3.5 §5.2`), the departure is declared explicitly.
Cross-organisation verifiers must be supplied a validation profile
declaring these departures before verification is attempted.

---

## Serialization Rules

Evidence Objects must be serialized using canonical JSON.

Required rules:

1. UTF-8 encoding only.
2. Lexicographic ordering of object keys at every level.
3. No insignificant whitespace.
4. No comments.
5. **Nullable fields are present with explicit `null` values** — they
   are not omitted. This is a declared departure from
   `CVS_ARCHITECTURE_v3.5 §5.2`, which specifies optional fields are
   omitted entirely. This profile retains explicit nulls to preserve
   a stable, predictable schema surface across all decision cases.
   Cross-organisation validators must be informed of this departure.
6. Strings must be normalized before serialization (NFC Unicode
   normalization).
7. Numbers, if ever introduced, must use canonical decimal
   representation.
8. Arrays, if ever introduced, must preserve declared order.

---

## Hash Input Rule

To calculate `evidence_hash`:

1. Construct the full Evidence Object.
2. Set `integrity.evidence_hash` to `null`.
3. Canonically serialize the object per the rules above.
4. Hash the serialized bytes using the declared `hash_algorithm`.
5. Insert the resulting digest into `integrity.evidence_hash`.

The `witness_attestation` block is included in the hash input.
The signature is computed over the `evidence_object_id`, not the
full Evidence Object. See `CVS_ARCHITECTURE_v3.5 §3.5` for the
full signing sequence.

---

## Hash Output Format

Hash values are represented as lowercase hexadecimal strings unless
a profile explicitly defines another encoding.

Required default format:
sha256:<lowercase_hex_digest>

---

## Proposal Hash

`proposal_hash` must be calculated from the exact proposal payload
evaluated by the boundary.

The witness must not normalize, enrich, or reinterpret the proposal
payload.

---

## Decision Hash

`decision_hash` must be calculated from the exact decision payload
emitted by the boundary.

The decision payload must include, at minimum:

- decision id
- proposal id
- decision value (`ALLOW` or `DENY`)
- invariant id (or `null` on ALLOW or evaluation_error)
- invariant result (`ALL_PASS`, `inv_<N>`, or `evaluation_error`)
- specification hash

---

## Specification Hash

`specification_hash` binds the observed decision to the specification
active at the boundary when the decision occurred.

The witness records the specification hash supplied by the boundary.

The witness does not calculate admissibility.

For 512-conformant gates the canonical specification hash is:
7B08C024B77A24830C15E7952D6E54BED383AA960F4C74A71FF95CE51F4D80F5

---

## Merkle Leaf Hash

Default construction:
merkle_leaf_hash = hash(evidence_hash)

A profile may include domain separation:
merkle_leaf_hash = hash("CVS-EBI-MERKLE-LEAF" || evidence_hash)

If domain separation is used, it must be declared in the validation
profile.

---

## Previous Evidence Hash

`previous_evidence_hash` is used for witness-chain continuity.

Rules:

- First evidence object in a chain must set this field to `null`.
- Subsequent evidence objects must reference the prior object's
  `evidence_hash`.
- A mismatch creates a witness-layer chain continuity break and must
  be recorded as gap evidence.
- A chain break must not influence gate admissibility.

---

## Witness Attestation

The `witness_attestation` block is part of the Evidence Object and
is therefore included in the `evidence_hash` input.

The `signature` value itself is computed over `evidence_object_id`
using the HSM-held private key. The private key never leaves the HSM
boundary.

The corresponding public key must be pre-published in the federation
directory (`_cvs.<domain>` or `/.well-known/cvs-federation.json`)
before any events are signed. Verification requires no operator
cooperation — the public key is available independently.

Valid signing algorithms: `ECDSA-secp256k1`, `ECDSA-secp256r1`,
`RSA-2048`, `RSA-4096`, `EdDSA-Ed25519`. Proprietary signing schemes
are not conformant per `CVS_ARCHITECTURE_v3.5 §5.2`.

---

## Forbidden Inputs

The following must not be included in canonical hash construction:

- local debug logs
- runtime stack traces
- mutable counters not present in the Evidence Object
- network lookups
- external policy mappings
- trust scores
- confidence scores
- model explanations
- natural-language interpretation layers

---

## Determinism Test

A conformant implementation must pass this test:
same Evidence Object

same canonicalization rules
same hash algorithm
= same evidence_hash


If two independent validators cannot reproduce the same hash, the
Evidence Object is non-conformant.

---

## Cross-Organisation Validation Profile Requirements

When supplying an Evidence Object for cross-organisation verification,
the following departures from `CVS_ARCHITECTURE_v3.5 §5.2` must be
declared in the accompanying validation profile:

1. Nullable fields are present as explicit `null` rather than omitted.
2. Gap evidence is embedded per Evidence Object rather than issued as
   separate gap marker objects.

Validators not informed of these departures will produce hash
mismatches on nullable fields and must not be treated as indicating
evidence tampering.

---

## Profile `cvs-canonical-1` (reference implementation)

**Canonical source: `core/canonical.ts`.** This section describes that
code. If this text and the source differ, the source is what is built
and the difference is a defect to report.

`cvs-canonical-1` is the canonical serialization the reference
implementation in `core/` uses for every hash it computes. It is **not**
the profile defined in the sections above; the two disagree, and the
disagreements are declared at the end of this section.

### Rules

The profile is defined over JSON values: objects, arrays, strings,
finite numbers, booleans and `null`.

1. **Objects.** Every own enumerable string key is serialized. Keys are
   sorted in ascending order of UTF-16 code units (the default
   ECMAScript string sort), at every level. The sort is not
   locale-aware and applies no normalization.
2. **Null and absent members are the same content.** An object member
   whose value is `null` (or `undefined`) is omitted entirely.
   `{"amount":100}` and `{"amount":100,"approved_by":null}` serialize
   to the same bytes and hash the same. This is by design.
3. **Arrays.** Order is preserved. A `null` (or `undefined`) element is
   kept as `null`, so positions do not shift.
4. **`__proto__` is an ordinary key.** An own key named `__proto__` is
   sorted and serialized like any other key.
5. **Scalars** are written as ECMAScript `JSON.stringify` writes them:
   strings with JSON escaping and no other transformation, numbers in
   the shortest round-trip form, `true` / `false`.
6. **No whitespace** between tokens.
7. **No Unicode normalization.** Strings and keys are serialized as
   given. A precomposed and a decomposed form of the same character
   are different content.
8. **Hashing.** The serialized string is encoded as UTF-8 and hashed
   with SHA-256. The digest is lowercase hex; where a prefixed form is
   used it is `sha256:<hex>`.

### Naming the profile in signed content

The null rule (2) means a verifier must know which rule produced a
hash. Evidence Objects issued with `descriptor_version` `"1.1"` carry
`canonical_profile: "cvs-canonical-1"` inside the payload whose hash is
signed. See `02_EVIDENCE_MODEL/EVIDENCE_OBJECT.md` § Reference
Implementation Binding and `core/evidence-id.ts`.

### Objects issued before the profile was named (`descriptor_version` `"1.0"`)

Objects issued with `descriptor_version` `"1.0"` were hashed under the
same rules with one difference: an own `__proto__` key was silently
dropped. That was a defect. Those objects stay under their original
rule — the reference implementation keeps the earlier serializer
(`canonicalSerializeLegacy` in `core/canonical.ts`) for recomputing them
and uses it for nothing else. No issued identifier is recomputed under
a different rule.

For every value that has no own `__proto__` key, the earlier serializer
and `cvs-canonical-1` produce identical bytes.

### Declared disagreements with the sections above

These are stated, not reconciled. The code was not changed to match
this document, and this document's earlier sections were not changed to
match the code.

| Point | This document, sections above | `cvs-canonical-1` as built |
|---|---|---|
| Nullable fields | Rule 5: present with explicit `null`, not omitted | `null` object members omitted |
| Unicode | Rule 6: strings NFC-normalized before serialization | No normalization |
| Numbers | Rule 7: "canonical decimal representation" | ECMAScript shortest round-trip form (for example `1e+21`) |
| Merkle leaf | `merkle_leaf_hash = hash(evidence_hash)` | The leaf is the `evidence_object_id` itself, unhashed (`core/merkle.ts`) |
| Chain link | `previous_evidence_hash` references the prior object's `evidence_hash` | `chain_reference` holds the prior object's `evidence_object_id` (`core/chain.ts`) |
| Attestation in the hash input | The `witness_attestation` block is included in the `evidence_hash` input | The attestation is not part of any hash input; it signs the `evidence_object_id` (`core/keys.ts`) |
| Key custody | Signature produced with an HSM-held key | Software custody: key held in the witness's own database (`core/keys.ts`) |

Inputs outside JSON values (for example a top-level `null`, non-finite
numbers, date objects) are outside the profile. The reference
implementation does not reject all of them; do not rely on what it
does with them.
