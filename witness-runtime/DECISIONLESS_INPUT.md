# Witness Runtime Interface — Decisionless Input

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

## Purpose

This is the decisionless companion to `WITNESS_INTERFACE.md`.

`WITNESS_INTERFACE.md` defines what a witness receives from a 512
Commit Gate: a boundary event carrying a decision. This document
defines what a witness receives from a platform with **no gate in
the path**: an Action emission, from which the witness constructs an
Action Object per `evidence-spec/ACTION_OBJECT_SCHEMA.md` (profile
`cvs-action-1.1`).

It is the receiving half of the seam whose sending half is
`ADAPTER_CONTRACT.md`. Everything in `WITNESS_INTERFACE.md` about
the witness's place applies unchanged: the witness sits beside the
platform, never inside it; it receives asynchronously; it never
blocks, modifies, or reinterprets what it observes.

An Action Object evidences that an action was **observed**. Nothing a
witness does under this document turns it into evidence that the
action was permitted, evaluated, allowed, or denied.

---

## Action Emission Input

The emission a witness receives carries exactly these fields: the
emitter-asserted fields of the Action Object profile, plus the
`surface_id` that `ADAPTER_CONTRACT.md` §1 requires on every
emission.

```json
{
  "schema_version": "cvs-action-1.1",
  "surface_id": "string",
  "correlation_id": "string",
  "emission_sequence": "integer >= 1",
  "actor_id": "string",
  "runtime_id": "string",
  "action_class": "string",
  "target_surface": "string",
  "intent_hash": "string|null"
}
```

| Field | Source | Becomes |
|---|---|---|
| `schema_version` | Emitter | `schema_version` of the Action Object |
| `surface_id` | Emitter | Checked against the Declared Observation Surface; not carried in the Action Object |
| `correlation_id` | Emitter | `correlation.correlation_id` |
| `emission_sequence` | Emitter | `correlation.emission_sequence` |
| `actor_id` | Emitter (asserted, not authenticated) | `identity.actor_id` |
| `runtime_id` | Emitter | `identity.runtime_id` |
| `action_class` | Emitter | `action_evidence.action_class` |
| `target_surface` | Emitter | `action_evidence.target_surface` |
| `intent_hash` | Emitter (hashed before the action), or `null` | `action_evidence.intent_hash` |

All nine fields are required. `intent_hash` is present as `null`
where the emitter declared no intent (`ACTION_OBJECT_SCHEMA.md`,
declared departure 1).

---

## Rejections

The witness rejects an emission, and records the rejection, when:

1. **It carries a decision.** A `decision`, `invariant_result` or
   `invariant_id` field at **any depth** of the emission. The profile
   cannot carry a decision (`ACTION_OBJECT_SCHEMA.md`, "How an
   observed action with no decision is represented"); an emission
   that tries is claiming what no gate produced. The witness does not
   strip the field and continue: it rejects the emission.
2. **It supplies a witness-only field.** Any of `action_object_id`,
   `witness_id`, `action_descriptor_hash`, `monotonic_timestamp`,
   `witness_timestamp`, `anchor_timestamp`, `action_hash`,
   `previous_action_hash`, `merkle_leaf_hash`, `witness_attestation`,
   `witness_metadata`, `gap_evidence`, `witness_version`,
   `hash_algorithm` or `anchor_status`. These are the witness's own
   acts. An emitter that supplies them is originating witness
   evidence (`ADAPTER_CONTRACT.md` §6).
3. **It carries an unknown field**, or **lacks a required one**
   (`ADAPTER_CONTRACT.md` §3: new fields require a schema version).
4. **Its `schema_version` is not `cvs-action-1.1`.** A 1.0 emission
   has no `emission_sequence`, so per-emission idempotency cannot be
   applied to it.
5. **Its `correlation_id` is missing or empty.**
6. **Its `emission_sequence` is not an integer of 1 or more.**
7. **Its `surface_id` is not declared**, or its `action_class` is not
   a class that surface declares (`ADAPTER_CONTRACT.md` §1).
8. **It conflicts with a used identity** — see Idempotency.

A rejection is evidence, not a discard: the witness records the
reason, the time it observed the emission, and the canonical hash of
the emission as received. "Rejected events are recorded, not
dropped" (`example/witness.py`, ingest contract).

---

## Idempotency

The identity of an emission is the pair (`correlation_id`,
`emission_sequence`). This matches the boundary seam's per-event
keying, where the `request`, `evaluation` and `execution_outcome`
events of one correlation are ingested separately and keyed
individually (`ADAPTER_CONTRACT.md` §4).

- **Identical retry** — a used pair with identical content: the
  witness returns the original receipt. It constructs no second
  Action Object and appends nothing to the chain.
- **Conflicting content** — a used pair with different content: the
  witness rejects the emission and records the rejection. The
  original Action Object stands.
- **New pair** — a sequence not yet used under this
  `correlation_id`: a new emission. The witness constructs a new
  Action Object and returns a new receipt.

"Identical" means identical canonical serialisation
(`CANONICALIZATION.md`).

---

## Action Object Construction

For an accepted emission, the witness:

1. assigns `witness_id`, `monotonic_timestamp` and
   `witness_timestamp` from its own clock and identity;
2. computes `action_descriptor_hash` from the emission, exactly as
   received — never normalised, enriched or reinterpreted — by the
   construction in `ACTION_OBJECT_SCHEMA.md`, Field Requirements;
3. computes `action_object_id` by the recommended construction in
   the same section;
4. sets the chain reference (below);
5. sets the gap block (below);
6. signs `action_object_id` → `witness_attestation`;
7. sets `anchor_timestamp` to `null` and `anchor_status` to its
   current anchoring state;
8. computes `action_hash` and `merkle_leaf_hash` by declared
   departure 3;
9. appends the object to its chain and returns the receipt.

No step fetches external state.

### Chain reference

`previous_action_hash` is the `action_hash` of the object the
witness appended immediately before this one, in witness order, or
`null` for the first object in the witness's chain. Witness order is
the order of acceptance; it is not reordered by `emission_sequence`.
Where the witness cannot link to its previous object, it must not
fabricate the link: it records a chain continuity break as gap
evidence (`WITNESS_INTERFACE.md`, Chain Continuity Rule).

### Gap block

`gap_evidence` is the witness's own statement and is set only by the
witness:

- `gap_detected: false` and all other gap fields `null` when the
  witness's observation was continuous up to this object;
- `gap_detected: true`, with a witness-layer `gap_reason`
  (`WITNESS_UNAVAILABLE`, `ANCHOR_DELAYED`, `STORAGE_OUTAGE`,
  `HASH_MISMATCH`, `RUNTIME_RESTART`, `CHAIN_CONTINUITY_BREAK`) and
  the gap's edges, when the witness's own observation degraded before
  this object.

Silence on a declared surface past its threshold is reported as the
witness's `coverage_gap_detected` event (`ADAPTER_CONTRACT.md` §1),
not inside an Action Object. A gap is never smoothed, reconstructed
or presented as an action outcome (`FAILURE_AND_GAPS.md`).

---

## Receipt — the Attestation the Witness Returns

```json
{
  "state": "witnessed",
  "contract_version": "cvs-action-input/1",
  "correlation_id": "string",
  "emission_sequence": "integer",
  "action_object_id": "string",
  "action_hash": "string",
  "anchor_tx_id": "string|null",
  "witness_attestation": {
    "signature": "string",
    "algorithm": "string",
    "key_id": "string"
  }
}
```

- `witness_attestation` is the Action Object's own attestation: the
  witness's signature over `action_object_id`, with the custody
  requirement of `ACTION_OBJECT_SCHEMA.md` (Integrity).
- `anchor_tx_id` is `null` until settlement.
- An identical retry returns this same receipt, byte for byte.
- A receipt attests observation. It is not an ALLOW, not an
  approval, and not evidence that a gate would have allowed the
  action (`ADAPTER_CONTRACT.md` §6).

A rejection returns a rejection record — `state: "rejected"`,
`contract_version`, `reason`, observation time, and the hash of the
emission as received — not a receipt.

---

## Example Grade

`example/action_receiver.py` implements this document at example
grade, with the same declared substitutions as the example witness:
HMAC-SHA256 with a local key in place of an Ed25519 attestation, an
in-memory chain in place of a WORM store, and no ledger submission
(`anchor_status` stays `NOT_ANCHORED`). It does not implement silence
detection; the example witness's `check_gaps()` does that for its
own events. `conformance/test_action_profile.py` exercises it.

---

## Normative References

| Document | Relevance |
|---|---|
| `evidence-spec/ACTION_OBJECT_SCHEMA.md` | The profile this input produces (`cvs-action-1.1`) |
| `witness-runtime/WITNESS_INTERFACE.md` | The boundary-event interface this document accompanies; asynchronous operation; chain continuity; external state rule |
| `witness-runtime/ADAPTER_CONTRACT.md` | The sending side: DOS entry, emission points, transport, idempotency keying (§4), `correlation_id` (§5), prohibitions (§6) |
| `witness-runtime/FAILURE_AND_GAPS.md` | Gap semantics and prohibited gap behaviour |
| `evidence-spec/CANONICALIZATION.md` | Serialisation and hashing |
| `CVS_ARCHITECTURE_v3.5` §3.1, §3.6, §9.1 | Evidence Object minimum fields; DOS; witness fail-open |
