# Action Object Schema — the Decisionless Profile

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

## Purpose

The canonical Evidence Object (`CVS_ARCHITECTURE_v3.5.md` §3) is
built around an execution-boundary decision: a gate evaluated a
proposal and emitted ALLOW or DENY, and the witness recorded it. The
512 profile of that structure is `EVIDENCE_OBJECT_SCHEMA.md` in this
directory.

Many emitters have **no gate in the path**. An agent runtime calling
tools, invoking a model, or changing state produces actions worth
evidencing, but no boundary evaluated them and no decision exists.
This document defines the Action Object: a domain profile of
`CVS_ARCHITECTURE_v3.5` §3 for those emitters. It carries everything
§3.1 requires of an Evidence Object — identifier, observation
timestamp, event descriptor, evidence hash, chain reference, witness
attestation — with the decision removed, because there is none.

An Action Object evidences that an action was **observed**. It does
not evidence that the action was permitted, evaluated, or correct.

---

## How an observed action with no decision is represented

Explicitly, and only this way:

- The object carries **no `decision` field**. Not `null`, not
  `"NONE"`, not `"OBSERVED"`, not `"GAP"`. The field is absent.
  (`GAP` is not a valid decision value in any CVS profile —
  `EVIDENCE_OBJECT_SCHEMA.md`, "Invalid Evidence Conditions";
  `witness-runtime/FAILURE_AND_GAPS.md`: GAP is never a valid 512
  output token, and a gap is witness-layer evidence, not a decision.)
- The object carries **no `invariant_result` and no `invariant_id`
  field**. No invariant was evaluated; there is no result to record,
  and the witness must not fabricate one.
- What the gate profile binds with `proposal_hash`, `decision_hash`
  and `specification_hash`, this profile binds with
  `action_descriptor_hash` (what was observed) and, where the
  emitter has one, `intent_hash` (what the emitter declared it was
  about to do, hashed before the action — the Step 1 intent hash of
  `CVS_ARCHITECTURE_v3.5` §3.5, whose actor is "512 kernel (or
  source system if no kernel deployed)").
- A validator for this profile **MUST reject** an Action Object that
  contains a `decision`, `invariant_result`, or `invariant_id`
  field anywhere in the object. Their presence means the object is
  claiming a decision that this profile cannot support.

## This profile cannot evidence a DENY

A DENY is a gate decision. Where no gate is in the path, no DENY
event exists, and nothing in this profile can stand in for one:

- Decision evidence exists only where a boundary evaluated and
  emitted a decision — the honest-null DENY and dead-gate cases of
  `CONFORMANCE.md` test 2.1 are both *gate* cases (a running gate
  that cannot complete evaluation; a gate that is not running and
  issues nothing). Neither exists without a gate.
- An emitter that needs DENY evidence must put a gate in the path
  and use the decision profile (`EVIDENCE_OBJECT_SCHEMA.md`). This
  profile is not a substitute, and an Action Object must never be
  presented — in a dispute, an underwriting review, or a conformance
  claim — as evidence that an action was denied, refused, or
  blocked. The action happened; that is all the object says.
- Symmetrically, an Action Object is not evidence of an ALLOW. The
  presence of a chained, attested Action Object means the action
  was observed, not that it was authorised.

---

## Canonical JSON Shape

```json
{
  "schema_version": "cvs-action-1.1",
  "identity": {
    "action_object_id": "string",
    "actor_id": "string",
    "runtime_id": "string",
    "witness_id": "string"
  },
  "action_evidence": {
    "action_class": "string",
    "target_surface": "string",
    "intent_hash": "string|null",
    "action_descriptor_hash": "string"
  },
  "correlation": {
    "correlation_id": "string",
    "emission_sequence": "integer >= 1"
  },
  "temporal_evidence": {
    "monotonic_timestamp": "string",
    "witness_timestamp": "string",
    "anchor_timestamp": "string|null"
  },
  "integrity": {
    "action_hash": "string",
    "previous_action_hash": "string|null",
    "merkle_leaf_hash": "string",
    "witness_attestation": {
      "signature": "string",
      "algorithm": "string",
      "key_id": "string"
    }
  },
  "witness_metadata": {
    "witness_version": "string",
    "hash_algorithm": "string",
    "anchor_status": "NOT_ANCHORED|PENDING|ANCHORED|FAILED|DELAYED"
  },
  "gap_evidence": {
    "gap_detected": false,
    "gap_reason": null,
    "gap_start": null,
    "gap_end": null
  }
}
```

All top-level objects are required. All fields are required.
Nullable fields must be present with explicit `null` values when no
value exists (declared departure 1, below). Omitting a required
field invalidates the Action Object.

---

## Serialisation Note — Declared Profile Departures

The canonical CVS serialisation rules (`CVS_ARCHITECTURE_v3.5`
§5.2) state that optional fields are omitted entirely rather than
set to null, and `CVS_IMPLEMENTATION_v2.10` §2.3 models gaps as
separate gap marker objects. This profile departs from the
canonical rules in four cases, mirroring the two departures
already declared by `EVIDENCE_OBJECT_SCHEMA.md` and adding two:

1. **Nullable fields are present with explicit null values**
   (`intent_hash`, `anchor_timestamp`, `previous_action_hash`, and
   all `gap_evidence` fields) rather than omitted. Same departure
   as `EVIDENCE_OBJECT_SCHEMA.md` departure 1, for the same reason:
   a stable schema surface for validators.
2. **`gap_evidence` is embedded in every Action Object** as a block
   with `gap_detected: false` when no gap exists, rather than
   issued as separate gap marker objects. Same departure as
   `EVIDENCE_OBJECT_SCHEMA.md` departure 2. The `gap_reason` values
   are the witness-layer vocabulary of `EVIDENCE_OBJECT_SCHEMA.md`
   (`WITNESS_UNAVAILABLE`, `ANCHOR_DELAYED`, `STORAGE_OUTAGE`,
   `HASH_MISMATCH`, `RUNTIME_RESTART`, `CHAIN_CONTINUITY_BREAK`) —
   witness-layer only; this profile has no gate layer and no
   gate-layer gap vocabulary applies to it.
3. **Profile field naming and hash input.** The decision-centric
   integrity field `evidence_hash` is named `action_hash` in this
   profile, and the chain reference is `previous_action_hash`. The
   hash procedure is: construct the full object; set
   `integrity.action_hash` **and** `integrity.merkle_leaf_hash` to
   `null` (the leaf is derived from the hash and cannot be an input
   to it); canonically serialise per `CANONICALIZATION.md`; hash
   with the declared `hash_algorithm`; insert the digest as
   `action_hash`. Then `merkle_leaf_hash` =
   hash(`action_hash` digest), the default construction of
   `CANONICALIZATION.md`, computed over the 32 raw bytes of the
   digest (not over its `sha256:`-prefixed text form). All other canonicalisation rules of
   `CANONICALIZATION.md` apply unchanged (UTF-8, lexicographic key
   ordering at every level, no insignificant whitespace, NFC
   normalisation, `sha256:<lowercase_hex>` output format).

4. **One integer field.** `correlation.emission_sequence` is a
   JSON integer. It is serialised in canonical decimal form —
   no sign, no leading zeros, no fraction, no exponent — per
   `CANONICALIZATION.md` rule 7 ("Numbers, if ever introduced, must
   use canonical decimal representation"). It is the only number in
   the profile.

All four departures must be declared in the validation profile
supplied to any cross-organisation verifier, exactly as
`CANONICALIZATION.md` requires for the 512 profile's departures. A
validator not informed of them will produce hash mismatches and
must not treat them as evidence of tampering.

---

## Field Requirements

### Identity

- **`action_object_id`** — unique identifier for the object.
  Deterministic or collision-resistant. Recommended construction:
  the canonical hash of the object
  `{"correlation_id", "emission_sequence", "runtime_id", "witness_id"}`,
  serialised per `CANONICALIZATION.md`. Profile 1.1 keys the
  identifier on the emission's identity rather than on observation
  time, so an identical retry of one emission yields the same
  identifier (see Correlation, below; `ADAPTER_CONTRACT.md` §4).
- **`actor_id`** — identifier of the actor whose action was
  observed (the agent, process, or service identity the emitter
  asserts). The witness records the asserted identity; it does not
  authenticate the actor.
- **`runtime_id`** — identifier of the runtime environment where
  the action occurred (the emitter's runtime, not the gate's —
  there is no gate).
- **`witness_id`** — identifier of the CVS witness instance
  emitting the object.

### Action evidence

- **`action_class`** — the class of action observed. Emitter-defined
  within its Declared Observation Surface; the example values used
  by adapters are `tool_call`, `model_invocation`, and
  `state_change` (see `witness-runtime/ADAPTER_CONTRACT.md`). The
  class must be one the surface's DOS entry declares
  (`CVS_ARCHITECTURE_v3.5` §3.6: expected event classes are a DOS
  entry field).
- **`target_surface`** — the tool or surface the action hit: the
  tool name, API, or resource the actor acted on. A descriptor,
  never the payload: descriptors **MUST NOT** contain payload data
  (`CVS_ARCHITECTURE_v3.5` §3.1).
- **`intent_hash`** — canonical hash of the emitter's declared
  intent, captured before the action, where the emitter has one
  (§3.5 Step 1). `null` where the emitter produces no pre-action
  intent. When `null`, the object binds the observed action only;
  nothing connects it to a prior declaration.
- **`action_descriptor_hash`** — canonical hash of the action
  descriptor as observed: the object
  `{"action_class", "actor_id", "intent_hash", "target_surface"}`,
  serialised per `CANONICALIZATION.md`, with `intent_hash` present as
  `null` where the emitter declared no intent (declared departure 1). The witness must not normalise,
  enrich, or reinterpret the descriptor before hashing (the
  proposal-hash rule of `CANONICALIZATION.md`, applied to
  descriptors).

### Correlation

- **`correlation_id`** — threads every Action Object of one
  multi-step run, the role `correlation_id` plays for boundary
  events in the minimum user-facing receipt
  (`CVS_ARCHITECTURE_v3.5` §3.5) and in the `512-witness/1` seam
  (`CVS_IMPLEMENTATION_v2.10` §6.2: stages submitted "under one
  `correlation_id`"). Required. An emission without one cannot be
  threaded and, at the reference seam, is rejected
  (see `ADAPTER_CONTRACT.md`).
- **`emission_sequence`** — the emission's position within its
  `correlation_id`: a JSON integer, starting at 1, assigned by the
  emitter at emission and incremented by one for each further
  emission of the run. It is monotonic within the correlation and
  never reused for different content. The pair
  (`correlation_id`, `emission_sequence`) is the emission's identity:
  an identical retry carries the same pair; a different action
  carries a different sequence. Idempotency at the witness keys on
  this pair (`ADAPTER_CONTRACT.md` §4; the receiving side is
  `witness-runtime/DECISIONLESS_INPUT.md`). Required.

### Temporal evidence

- **`monotonic_timestamp`** — runtime monotonic time captured by
  the witness; ordering, replay validation, continuity.
- **`witness_timestamp`** — wall-clock time assigned by the witness
  (ISO 8601 UTC). This is the §3.1 Observation Timestamp: sourced
  from a synchronised clock, monotonic within the chain, with clock
  source and precision disclosed by the deployment.
- **`anchor_timestamp`** — timestamp returned by the settlement
  layer. Nullable; anchoring is asynchronous and its absence does
  not invalidate the object.

### Integrity

- **`action_hash`** — canonical hash of the object, per the
  procedure in declared departure 3.
- **`previous_action_hash`** — hash of the previous Action Object
  in the witness chain; `null` for the first object. A mismatch is
  a chain continuity break and must be recorded as gap evidence
  (the previous-evidence-hash rule of `CANONICALIZATION.md`).
- **`merkle_leaf_hash`** — `hash(action_hash)` by default, for
  batching and anchoring.
- **`witness_attestation`** — `signature`, `algorithm`, `key_id`,
  with the same valid algorithm set and the same custody
  requirement as `EVIDENCE_OBJECT_SCHEMA.md`: the private key must
  never leave the HSM boundary, and the public key must be
  pre-published in the federation directory before any objects are
  signed. The attestation attests only that the action was observed
  at the stated time and recorded as described — never that the
  action was permitted or correct.

### Witness metadata

- **`witness_version`**, **`hash_algorithm`** (`SHA-256` default;
  `SHA-3-256` acceptable; proprietary functions are not
  conformant), **`anchor_status`** — as in
  `EVIDENCE_OBJECT_SCHEMA.md`. Anchoring state is witness
  metadata, not authority over the action.

### Gap evidence

As in `EVIDENCE_OBJECT_SCHEMA.md`, witness-layer only. A gap in a
decisionless chain means observation degraded; it says nothing
about any action's legitimacy, and it must never be smoothed,
reconstructed, or presented as an action outcome.

---

## Worked Example

Two actions by an agent runtime under one `correlation_id`: a
`model_invocation` with no declared intent (emission 1), then a
`tool_call` against a payments API with intent declared in advance
(emission 2). Neither is anchored yet. The `signature` values are a
stand-in — a real Ed25519 signature cannot be produced inside a
document — and are written as zeros so that no reader mistakes them
for one.

Every hash is derived from the inputs below and is **recomputed by
the conformance suite** (`conformance/test_action_profile.py`), not
asserted: the declared intent hashes to `intent_hash`; each emission
hashes to its `action_descriptor_hash` and `action_object_id` by the
constructions in Field Requirements; each object hashes to its
`action_hash` and `merkle_leaf_hash` by declared departure 3; and
emission 2's `previous_action_hash` is emission 1's `action_hash`.
Emission 1 is the first object in this witness's chain, so its
`previous_action_hash` is `null`.

**Inputs** — the emitter's declared intent (hashed by the emitter;
only its hash travels), the two emissions as the witness received
them (`witness-runtime/DECISIONLESS_INPUT.md`), and the values the
witness assigned:

```json
{
  "declared_intent": {
    "actor_id": "agent-runtime-07",
    "operation": "refund.create",
    "order_ref": "order-1142",
    "target_surface": "payments-api"
  },
  "emissions": [
    {
      "action_class": "model_invocation",
      "actor_id": "agent-runtime-07",
      "correlation_id": "corr-run-4815",
      "emission_sequence": 1,
      "intent_hash": null,
      "runtime_id": "agent-runtime-07-eu1",
      "schema_version": "cvs-action-1.1",
      "surface_id": "agent-runtime-07-tools",
      "target_surface": "model-endpoint-eu1"
    },
    {
      "action_class": "tool_call",
      "actor_id": "agent-runtime-07",
      "correlation_id": "corr-run-4815",
      "emission_sequence": 2,
      "intent_hash": "sha256:c536f684b952af2624ee3391a41e67a20e790800d53fd7fa04f208751a5531bd",
      "runtime_id": "agent-runtime-07-eu1",
      "schema_version": "cvs-action-1.1",
      "surface_id": "agent-runtime-07-tools",
      "target_surface": "payments-api"
    }
  ],
  "witness_assigned": [
    {
      "monotonic_timestamp": "1048575.902",
      "witness_id": "cvs-witness-01",
      "witness_timestamp": "2026-11-30T14:03:10.885Z"
    },
    {
      "monotonic_timestamp": "1048576.221",
      "witness_id": "cvs-witness-01",
      "witness_timestamp": "2026-11-30T14:03:11.204Z"
    }
  ]
}
```

**Action Object — emission 1:**

```json
{
  "action_evidence": {
    "action_class": "model_invocation",
    "action_descriptor_hash": "sha256:3554f528e5695c8e6f6cafdcc6718dc60a4455b2bc0b06fd0c9a8b270ea7c324",
    "intent_hash": null,
    "target_surface": "model-endpoint-eu1"
  },
  "correlation": {
    "correlation_id": "corr-run-4815",
    "emission_sequence": 1
  },
  "gap_evidence": {
    "gap_detected": false,
    "gap_end": null,
    "gap_reason": null,
    "gap_start": null
  },
  "identity": {
    "action_object_id": "sha256:af7f4e35be8e6cb2158622fa386c70a43e859e703721322ee4dafe67982a95f0",
    "actor_id": "agent-runtime-07",
    "runtime_id": "agent-runtime-07-eu1",
    "witness_id": "cvs-witness-01"
  },
  "integrity": {
    "action_hash": "sha256:531612ca0a9d59a831b8682f27b291586b10c6344bbfb68130991f0aba7faa53",
    "merkle_leaf_hash": "sha256:8616b928237121bad92f6d6d238818d61508cd2af1e2f13e33be6b859d6caf97",
    "previous_action_hash": null,
    "witness_attestation": {
      "algorithm": "EdDSA-Ed25519",
      "key_id": "cvs-witness-01-key-2026-11",
      "signature": "00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
    }
  },
  "schema_version": "cvs-action-1.1",
  "temporal_evidence": {
    "anchor_timestamp": null,
    "monotonic_timestamp": "1048575.902",
    "witness_timestamp": "2026-11-30T14:03:10.885Z"
  },
  "witness_metadata": {
    "anchor_status": "PENDING",
    "hash_algorithm": "SHA-256",
    "witness_version": "cvs-witness/1.0"
  }
}
```

**Action Object — emission 2:**

```json
{
  "action_evidence": {
    "action_class": "tool_call",
    "action_descriptor_hash": "sha256:9ff0397ec157ff0d98e26e7b41e3eb49039d39ff571a2bfa06b49a24873bc255",
    "intent_hash": "sha256:c536f684b952af2624ee3391a41e67a20e790800d53fd7fa04f208751a5531bd",
    "target_surface": "payments-api"
  },
  "correlation": {
    "correlation_id": "corr-run-4815",
    "emission_sequence": 2
  },
  "gap_evidence": {
    "gap_detected": false,
    "gap_end": null,
    "gap_reason": null,
    "gap_start": null
  },
  "identity": {
    "action_object_id": "sha256:b5b838ba84440e2703d21593b949625f7a2ad2aaf18b8bc49dc317c01b9e6a75",
    "actor_id": "agent-runtime-07",
    "runtime_id": "agent-runtime-07-eu1",
    "witness_id": "cvs-witness-01"
  },
  "integrity": {
    "action_hash": "sha256:cabda28b78ce22bab97d6c0702c775278ca3c74908bad28cdc3d38b12a55613b",
    "merkle_leaf_hash": "sha256:6fdadc5a81267d4ffd1bf8f0701204852d248e78b02b3a00f097533a59bee658",
    "previous_action_hash": "sha256:531612ca0a9d59a831b8682f27b291586b10c6344bbfb68130991f0aba7faa53",
    "witness_attestation": {
      "algorithm": "EdDSA-Ed25519",
      "key_id": "cvs-witness-01-key-2026-11",
      "signature": "00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
    }
  },
  "schema_version": "cvs-action-1.1",
  "temporal_evidence": {
    "anchor_timestamp": null,
    "monotonic_timestamp": "1048576.221",
    "witness_timestamp": "2026-11-30T14:03:11.204Z"
  },
  "witness_metadata": {
    "anchor_status": "PENDING",
    "hash_algorithm": "SHA-256",
    "witness_version": "cvs-witness/1.0"
  }
}
```

Note what is not in either object: no decision, no invariant result,
no specification hash. Nothing in emission 2 says the refund was
allowed. If the run is later disputed, these objects prove that the
model was invoked and then the call was made, by the asserted actor,
at the witnessed times, in this order in the chain, under this
correlation and at these sequence positions — and nothing more.

---

## Invalid Action Object Conditions

An Action Object is invalid if:

- any required field is missing
- `emission_sequence` is absent, not an integer, or less than 1
- it contains a `decision`, `invariant_result`, or `invariant_id`
  field, at any level
- field ordering is non-canonical during hashing
- `witness_attestation` is absent or uses a prohibited algorithm
- the action descriptor contains payload data
- probabilistic confidence values are added
- interpretation or policy mapping is embedded in the object
- the action hash cannot be reproduced under the declared
  procedure

---

## Architectural Constraint

The witness records what the emitter did.

Where there is no gate, the witness does not invent one.

---

## Profile Versions

| Version | Date | Change |
|---|---|---|
| `cvs-action-1.0` | 2026-12-04 | Initial profile (red-team deliverable). |
| `cvs-action-1.1` | 2026-12-04 | Adds `correlation.emission_sequence`, the per-emission identity within a `correlation_id`. Recommended `action_object_id` construction rekeyed from observation time to the emission's identity, so identical retries share an identifier. `action_descriptor_hash` inputs declared. Declared departure 4 added (the integer field); departure 3 states that the Merkle leaf is hashed over the raw digest bytes. Worked example regenerated as a two-emission run and recomputed by `conformance/test_action_profile.py`. The forbidden fields are unchanged: no `decision`, `invariant_result` or `invariant_id`. |

A `cvs-action-1.0` object carries no `emission_sequence` and is not a
valid `cvs-action-1.1` object. A receiver of profile 1.1 does not
accept 1.0 emissions: without a sequence, per-emission idempotency
cannot be applied.
