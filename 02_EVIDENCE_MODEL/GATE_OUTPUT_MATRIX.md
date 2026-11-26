# Gate Output Matrix

This document defines the complete set of gate completion states
and the corresponding witness layer classifications.

It exists to eliminate semantic slippage between:

- gate outputs (ALLOW or DENY — produced by the gate)
- evidence chain gaps (produced by the witness layer)
- per-constraint unevaluated states (per-constraint, not gate-level)

These are distinct. They must not be conflated in documentation,
implementation, or evidence records.

---

## The Core Rule

The gate produces exactly two output values:

- **ALLOW** — all seven invariants evaluated and satisfied
- **DENY** — one or more invariants evaluated and not satisfied

There is no third gate output value.

When a running gate cannot complete evaluation, it fails open as
transparent denial: it returns an **honest-null DENY**
(deny_cause: evaluation_unavailable) that names its reason code.
The commit path remains closed. The DENY is a gate decision and is
witnessed as a DENY Evidence Object — not as a gap.

When the gate is not running, it issues nothing. With no ALLOW,
nothing commits: the commit path holds and records the hold as its
own act. The CVS sidecar records the period as an **evidence chain
gap**. That gap record is a CVS sidecar record — not a gate output.

---

## Matrix

| Scenario | Gate evaluation completed? | Per-constraint evaluation complete? | Gate result present in Evidence Object? | Witness layer classification |
|---|---|---|---|---|
| **Normal — ALLOW** | Yes | Yes — all seven pass | Yes — ALLOW | Validation Result event emitted; Evidence Object contains ALLOW, spec hash, per-invariant pass results |
| **Normal — DENY** | Yes | Yes — one or more fail | Yes — DENY | Validation Result event emitted; Evidence Object contains DENY, spec hash, per-invariant results, violated constraint detail |
| **Honest-null DENY — gate running, evaluation incomplete** | No | No — evaluation could not complete | Yes — DENY (evaluation_unavailable; reason code in `failure_cause`) | Validation Result event emitted; DENY Evidence Object emitted with reason code and retry path; no gap record; commit path remains closed; execution does not proceed |
| **Dead gate — gate not running** | No | No — evaluation did not begin | No — the gate issued nothing | No Validation Result; commit path holds and records the hold (no ALLOW received); CVS sidecar emits gap record; execution does not proceed |
| **Per-constraint unevaluated** | Yes (partial) | No — one or more constraints could not be evaluated due to missing input | Yes — DENY (or no overall result if gate cannot resolve) | Validation Result event emitted with unevaluated indicators per affected constraint; see §Per-Constraint Unevaluated below |
| **Sidecar unavailable** | Gate state independent | Gate state independent | Gate result may exist locally | Witness layer gap in evidence chain; Evidence Objects queued locally; gap resolved on sidecar recovery |

---

## Scenario Detail

### Normal — ALLOW

All seven invariants evaluated. All seven pass.

Gate emits: ALLOW  
Witness emits: Validation Result (Observation Point 2) containing:
- `overall_result`: ALLOW
- `spec_hash`: hash of active compiled constraint set
- `per_invariant_results`: pass for each of I1–I7
- `evaluation_duration_us`: gate evaluation time

Evidence Object contains all three observation points linked by
`correlation_id`. No gap record is produced.

---

### Normal — DENY

All seven invariants evaluated. One or more fail.

Gate emits: DENY  
Witness emits: Validation Result (Observation Point 2) containing:
- `overall_result`: DENY
- `spec_hash`: hash of active compiled constraint set
- `per_invariant_results`: pass or fail per invariant
- `violated_constraint_detail`: the specific invariant(s) and
  condition(s) that failed
- `evaluation_duration_us`: gate evaluation time

A DENY is not a lesser event. It is evidence that the constraint
enforced correctly. DENY records are anchored with the same
integrity guarantees as ALLOW records.

Execution does not proceed. Commit path remains closed.

---

### Honest-Null DENY — Gate Running, Evaluation Incomplete

The gate is running but cannot complete evaluation: its self-check
fails, no declaration is loaded, or required live inputs are
missing. The gate fails open as transparent denial: it returns DENY
and names its reason code. The commit path remains closed.
Execution does not proceed.

Gate emits: DENY (deny_cause: evaluation_unavailable)  
Witness emits: Validation Result (Observation Point 2) containing the DENY

The DENY Evidence Object contains:
- `overall_result`: DENY
- `deny_cause`: evaluation_unavailable
- `failure_cause`: the gate's reason code, verbatim —
  `DENY-NULL-KERNEL-SELF-CHECK`, `DENY-NULL-NO-DECLARATION` or
  `DENY-VI-LIVE-INPUTS-MISSING`
- `retry_permitted`: true
- `spec_hash`: hash of active compiled constraint set

An honest-null DENY is a decision. It is witnessed as a DENY
Evidence Object, never as a gap record.

A timeout from which the gate can still return is an honest-null
DENY under the same reason codes. Where no answer reaches the
caller, the dead-gate case below applies.

---

### Dead Gate — Gate Not Running

The gate is not running: it has crashed, lost power, or cannot be
reached. It issues nothing — no ALLOW and no DENY. With no ALLOW,
nothing commits: the commit path holds and records the hold as its
own act, with its cause named (no ALLOW received / gate
unavailable). That record is never labelled a gate DENY. Execution
does not proceed.

Gate emits: nothing  
Commit path records: the hold, with its cause  
CVS sidecar emits: gap record containing:
- `gap_start`: timestamp when gate became unavailable
- `gap_end`: timestamp when gate recovered
- `gap_duration_seconds`: duration of unavailability period
- `gap_reason`: gate-layer gap vocabulary, not the witness-layer
  list (see §Two gap_reason Vocabularies) — gate unavailable /
  process crash / evaluation timeout (no answer reached the caller)
- `gate_output_during_gap`: deny_evaluation_unavailable — frozen
  schema vocabulary; in a gap record it records a commit-path hold,
  not a gate output
- `spec_hash`: hash of constraint set that would have been evaluated

**A gap record is not an ALLOW.** Constraint satisfaction was not
established. The commit boundary held — execution did not proceed.
The period is a gap, never a governed period.

No Validation Result is present for this period. The gap record is
the witness layer's record of it.

See `512-core/KERNEL/I6_CONSTITUTIONAL_ELABORATION.md §7, §11` (512 repository) for the
authoritative elaboration of gate fail-open (transparent denial)
and the commit path.

---

### Per-Constraint Unevaluated

The gate was functioning. Evaluation began. One or more specific
constraints could not be evaluated because a required input was
unavailable during context binding.

Gate behaviour: depends on `failure_mode_on_missing_input` declared
in the compiled constraint:
- If `DENY`: the gate returns an honest-null DENY under
  `DENY-VI-LIVE-INPUTS-MISSING` — gate fail-open (transparent
  denial), as in §Honest-Null DENY above. The unevaluated
  constraint is recorded as the violated constraint.
- If `UNEVALUATED`: the constraint is recorded as unevaluated. This
  is distinct from an honest-null DENY, and the overall result is
  never ALLOW: an ALLOW requires every constraint evaluated and
  satisfied (Rule 4).

Witness emits: Validation Result containing unevaluated indicators
per affected constraint.

**An unevaluated constraint is never treated as pass or allow.**
A missing input is not consent. A missing input is not satisfaction.

This state must not be confused with an evidence chain gap:

| | Per-constraint unevaluated | Evidence chain gap |
|---|---|---|
| Gate functioning? | Yes | No |
| Evaluation attempted? | Yes | No |
| Gate result present? | Yes (DENY or partial) | No |
| Caused by | Missing constraint input | Gate unavailability |
| Witness record | Validation Result with unevaluated indicators | Gap record |

---

### Sidecar Unavailable

The gate may be functioning. The CVS sidecar is unavailable.

Gate behaviour: unaffected — the gate is structurally independent
of the sidecar. ALLOW or DENY is produced normally.

Witness behaviour: Evidence Objects are queued locally by the
witness (witness fail-open). When the sidecar recovers, queued objects are
forwarded and the gap in the evidence chain is resolved.

If local queuing also fails: an evidence chain gap is recorded
for the period of total unavailability.

Execution is never blocked by sidecar unavailability.

---

## Critical Semantic Rules

These rules apply across all implementations. They are not
configuration options.

**Rule 1 — Unevaluated is never pass.**
A per-constraint unevaluated result does not satisfy the
constraint. It does not contribute to an ALLOW. Any system that
treats an unevaluated constraint as satisfied has broken the
binary model.

**Rule 2 — Gap record is not a gate output.**
An evidence chain gap record is produced by the witness layer,
not the gate. It records that evaluation did not occur. It is not
ALLOW. It is not DENY. It has no gate-output semantics.

**Rule 3 — Gap record and unevaluated are distinct.**
Do not conflate per-constraint unevaluated state with an overall
evidence chain gap. One occurs within a functioning evaluation
pass. The other records that no evaluation occurred.

**Rule 4 — ALLOW requires all seven.**
An ALLOW result is only valid when all seven invariants were
evaluated and all seven passed. An ALLOW with any unevaluated
constraint is a non-conformant result.

**Rule 5 — Dead-gate gap records confirm the commit boundary held.**
During a dead-gate period the gate issues nothing, and with no
ALLOW nothing commits. The gap record documents the period and
confirms that the commit path held — not that execution occurred
without evaluation, and not that the gate produced a DENY. An
honest-null DENY produces no gap record.

---

## Two gap_reason Vocabularies

`gap_reason` appears in two different records, with two
vocabularies that are not interchangeable:

- **Witness-layer gaps** — the Evidence Object's `gap_reason` field
  (`evidence-spec/EVIDENCE_OBJECT_SCHEMA.md`). Its enumerated list
  covers gaps in the witness's own continuity, availability,
  anchoring or emission.
- **Gate-layer gaps** — the CVS sidecar gap record for a dead-gate
  period (`observation_point: validation_gap`, `512_IMPLEMENTATION
  v3.5 §5.3`). Its `gap_reason` names why the gate issued nothing.

A value from one vocabulary is not valid in the other. This
document extends neither list.

---

## Relationship to Other Documents

- `ANTI_DRIFT.md §1.1` — gate output model and gate fail-open
  (transparent denial) behaviour defined
- `ANTI_DRIFT.md §2.1` — observation point model for honest-null
  DENY and dead-gate events
- `02_EVIDENCE_MODEL/PROOF_OBJECT_INTEGRITY.md` — Element 3
  (Decision Record) and per-constraint unevaluated semantics
- `CONFORMANCE.md` test 2.1 — event completeness requirements
  for evaluated, honest-null DENY and dead-gate events
- `512-main/512-ops/COMMIT_BOUNDARY_REFERENCE.md §4` — gate
  binary output model from the enforcement layer perspective
- `512-main/LAYER_REFERENCE.md` — what each layer produces and
  must not claim
