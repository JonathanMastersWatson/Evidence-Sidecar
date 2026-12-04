# Adapter Contract — Being Witnessed by a Third Party

## Purpose

This contract specifies the minimum a platform — an agent runtime,
a tool host, an execution surface — must implement so that a
third-party CVS witness can evidence its actions. It is the
platform side of the seam whose witness side is
`WITNESS_INTERFACE.md`.

Two evidence shapes come out of this seam:

- **Boundary events** from a platform with a 512 Commit Gate in the
  path, producing Evidence Objects per
  `evidence-spec/EVIDENCE_OBJECT_SCHEMA.md`.
- **Action emissions** from a platform with no gate in the path,
  producing Action Objects per
  `evidence-spec/ACTION_OBJECT_SCHEMA.md`.

The witness is a third party. It is not the platform's logging
feature, it does not run the platform's code, and the platform does
not operate it. Everything below follows from that separation.

---

## 1. Declared Observation Surface — entry requirements

No witnessing without a filed surface. Before the first emission, the
platform's surface must be entered in the witness's Declared
Observation Surface manifest (`CVS_ARCHITECTURE_v3.5` §3.6). Each
entry declares:

| DOS entry field | Requirement |
|---|---|
| `surface_id` | Stable identifier for this surface; used on every emission |
| Adapter type | How emissions reach the witness (the example DOS uses `https-push`; `CVS_IMPLEMENTATION_v2.10` §6 status note records the reference witness's HTTP endpoints) |
| Expected event classes | Every class this surface may emit — for decisionless surfaces: `tool_call`, `model_invocation`, `state_change`; for gate surfaces: the boundary event classes of `WITNESS_INTERFACE.md`. An emission of an undeclared class is rejected and the rejection is recorded |
| Silence threshold | Seconds of silence after which the witness **MUST** automatically emit `coverage_gap_detected` (§3.6, §9.1). Chosen by the platform, enforced by the witness |

Rules:

- Coverage claims are valid only against the filed manifest. An
  undeclared surface is not "partially covered"; it is not covered.
- Emissions from an undeclared surface, or of an undeclared class,
  are rejected — and the rejection is itself recorded as evidence
  (the example witness's ingest contract: "Rejected events are
  recorded, not dropped").
- A DOS change produces a new, anchored DOS version; prior DOS
  records are preserved (§9.1). A platform must not silently widen
  or narrow its declared surface.

## 2. Emission points

A platform emits at these points in its runtime. The three
observation points of `CONFORMANCE.md` test 2.1 (pre-validation,
validation-result, post-execution) are the gate-path form of the
same discipline.

| Emission point | When | Gate in path | No gate in path |
|---|---|---|---|
| **Before tool call** | After the runtime has formed the call, before it executes | The boundary event for the gate's evaluation (`execution_validation_request`, then the evaluation) | An Action emission with `intent_hash` set, where the runtime forms a declarable intent; the Action Object is completed after the call (see below) |
| **After tool call** | When the call returns or fails | The `execution_outcome` stage (the third stage of the `512-witness/1` seam, `CVS_IMPLEMENTATION_v2.10` §6.2) | An Action emission carrying the action descriptor; its hash binds what was observed, including that the call completed or failed — as descriptor data, never as a decision |
| **Model invocation** | Each time the runtime invokes a model | A boundary event if a gate evaluated the invocation; otherwise an action emission | An Action emission, `action_class: model_invocation`, `target_surface` naming the model endpoint |
| **State change** | Each time the runtime mutates state it owns (memory, files, external systems via tools are tool calls; this point covers the runtime's own state) | A boundary event if a gate evaluated the change; otherwise an action emission | An Action emission, `action_class: state_change` |

Emission is **complete or it is a gap**: every action at a declared
point is emitted, or the surface is silent and the witness's gap
detection speaks. Selective emission is a non-conformant pattern
(`CONFORMANCE.md`, "Partial or selective event emission that
conceals coverage gaps").

## 3. Transport and delivery guarantees

- **Asynchronous, always.** The witness runtime "must be decoupled
  from the commit path. The gate must not wait for witness
  completion. The gate must not depend on witness success."
  (`WITNESS_INTERFACE.md`, Asynchronous Operation.) The same holds
  for decisionless runtimes: emission is fire-and-forget into a
  local durable queue or spool; the runtime's next action never
  waits on the witness.
- **At-least-once delivery.** The platform's adapter retries a
  failed delivery from its local queue. Loss of the witness —
  outage, network partition, ledger unavailability — never blocks
  the platform (witness fail-open, `CVS_ARCHITECTURE_v3.5` §9.1);
  undelivered emissions are a gap the witness records, not a reason
  to stop.
- **No raw payloads.** Emissions carry descriptors and hashes,
  never original content payloads (§3.1: descriptors **MUST NOT**
  contain payload data; the `512-witness/1` seam rejects raw
  application payloads, §6.2). A platform that cannot describe an
  action without its payload emits the descriptor with the payload
  hash and omits the payload.
- **Unknown fields are rejected.** At the reference seam,
  conflicting content and unknown fields are rejected (§6.2). An
  adapter must not add fields and expect them to be carried; new
  fields require a schema version, not a hopeful emission.

## 4. Idempotency and retry semantics

Taken from the reference seam (`CVS_IMPLEMENTATION_v2.10` §6.2,
contract `512-witness/1`), and required of any adapter under this
contract:

- An **identical retry is idempotent**: re-delivering the same
  stage under the same `correlation_id` returns the original
  receipt; it does not create a second object and does not create a
  second obligation.
- **Conflicting content under a used `correlation_id` is
  rejected.** A retry that changes the stage's content is not a
  retry; it is a contradiction, and it is refused.
- Receipts are the adapter's delivery proof. The minimum receipt
  shape is the seam's: `state`, `contract_version`,
  `correlation_id`, `evidence_object_id`, `anchor_tx_id` (null
  until settlement). An adapter that has no receipt for an emission
  treats that emission as undelivered and retries it.
- Retry timing is the adapter's own; the witness imposes none,
  because the witness never blocks. A retry storm is a platform
  defect, recorded like anything else.

## 5. `correlation_id` — scope and lifetime

- **Scope:** one multi-step run — one user interaction, one agent
  task, one execution sequence. The `correlation_id` links all
  Evidence or Action Objects of that run into one verifiable
  sequence (§3.5: it "links all Evidence Objects associated with a
  user's interaction"); at the gate seam it threads the three
  stages — `request`, `evaluation`, `execution_outcome` — of one
  evaluation (§6.2).
- **Lifetime:** minted by the platform at the start of the run,
  carried on every emission of the run, and retired when the run
  ends. It is never reused for a second run: reuse would thread two
  runs into one apparent sequence, and conflicting content under a
  reused id is rejected (§6.2 semantics, §4 above).
- **Required:** an emission without a `correlation_id` cannot be
  threaded and is rejected (the example witness's validation:
  "missing correlation_id" is a rejection, recorded).
- The `correlation_id` is an identifier, not content. It carries no
  payload data and asserts nothing about the run's legitimacy.

## 6. What the platform must never do

- **Never block on the witness.** Not on ingest, not on anchoring,
  not on witness failure of any kind. A platform that stops because
  its witness stopped has inverted the architecture (§9.1: witness
  fail-open is non-negotiable; execution impact **MUST** always be
  zero). If the platform's own governance requires halting without
  evidence, that halt is the platform's *gate* decision, declared
  as such — never the witness's act and never blamed on it.
- **Never reinterpret an outcome.** The platform emits the values
  its boundary produced — the decision, the invariant result, the
  outcome — exactly as produced. "The witness records the value
  emitted by the boundary. It does not reinterpret it."
  (`EVIDENCE_OBJECT_SCHEMA.md`.) The platform side of the same
  rule: do not relabel, summarise, round, or translate an outcome
  before emission. A DENY emitted as "completed with warnings" is
  falsified evidence at the source, and no witness can repair it.
- **Never suppress an emission.** Not for failures, not for DENYs,
  not for actions the platform would rather not have witnessed.
  Suppression that succeeds is indistinguishable from silence, and
  silence is exactly what gap detection exists to expose — a
  platform that suppresses selectively has made its DOS a false
  declaration. This includes suppressing the *fact* of a gap:
  emissions must not be backdated or re-timestamped to make a
  silent window look covered (cf. `FAILURE_AND_GAPS.md` prohibited
  behaviour).
- **Never emit on the witness's behalf, and never originate
  witness events.** Gap events (`coverage_gap_detected`,
  `coverage_gap_closed`) are the witness's own acts. A platform
  that emits them is forging the record of its own silence.
- **Never treat a receipt as permission.** A witness receipt
  attests observation. It is not an ALLOW, not an approval, and not
  evidence that a gate would have allowed the action.

## 7. Field mapping — 512 boundary event → action profile

The boundary event fields are those of `WITNESS_INTERFACE.md`
("Boundary Event Input") — the minimum a gate emits. For a
decisionless emitter, each field maps to the Action Object
(`ACTION_OBJECT_SCHEMA.md`) or is explicitly **null** — meaning the
field is *absent* from the Action Object, per that profile's
representation rule — with the consequence of the null stated.

| 512 boundary event field | Action profile field | Consequence of the null |
|---|---|---|
| `proposal_id` | **null** | No evaluated proposal exists to bind to. The object cannot be tied to a specific request a gate assessed; `correlation_id` and `action_descriptor_hash` carry the threading instead |
| `decision_id` | **null** | There is no decision to reference. Nothing in the object can be cited as "the decision record" for the action |
| `runtime_id` | `identity.runtime_id` | — (carried: the runtime where the action occurred) |
| `decision` | **null** | The object evidences observation only. It cannot evidence an ALLOW or a DENY, and must not be presented as either (ACTION_OBJECT_SCHEMA, "This profile cannot evidence a DENY") |
| `invariant_result` | **null** | No constraint outcome is evidenced. The validation-result observation point of `CONFORMANCE.md` test 2.1 is absent by design; a conformance claim for a decisionless deployment must not assert it |
| `invariant_id` | **null** | No invariant can be cited as passed or failed for this action. Per-invariant audit of decisionless actions is impossible from these objects |
| `proposal_hash` | `action_evidence.intent_hash` (where the emitter has one) | Where the emitter has no pre-action intent, `intent_hash` is null and the object binds only what was observed: nothing connects the action to a prior declaration of intent |
| `decision_hash` | **null** | No decision payload exists to hash. Integrity is carried by `action_hash` over the observed descriptor instead |
| `specification_hash` | **null** | The object is not bound to a governing specification version. The spec-binding step of `VERIFICATION_PROTOCOL.md` cannot be performed for decisionless actions; no claim of the form "this action conformed to specification X" is supported |
| `boundary_monotonic_timestamp` | `temporal_evidence.monotonic_timestamp` | Carried, with a changed meaning: it orders by witness/runtime observation time, not by boundary decision time. Replay ordering for decisionless chains is observational, not decisional |

Every null in this table is a statement about the world, not a
defect in the object: the gate was not there, so its artifacts do
not exist. The adapter's obligation is to emit the nulls honestly —
absent fields, absent claims — and never to synthesise the missing
values to make an Action Object look like an Evidence Object.

---

## Normative references

| Document | What this contract takes from it |
|---|---|
| `CVS_ARCHITECTURE_v3.5` §3.1, §3.5, §3.6, §9.1 | Evidence Object minimum fields; intent hash and correlation; DOS entry requirements; witness fail-open |
| `CVS_IMPLEMENTATION_v2.10` §6.2 | The `512-witness/1` seam: stages under one `correlation_id`, idempotent identical retry, conflicting content and unknown fields rejected, receipt shape |
| `witness-runtime/WITNESS_INTERFACE.md` | Boundary event input fields; asynchronous operation; the gate must not wait |
| `witness-runtime/FAILURE_AND_GAPS.md` | Prohibited gap behaviour |
| `evidence-spec/EVIDENCE_OBJECT_SCHEMA.md` | The decision profile; "the witness records the value emitted by the boundary" |
| `evidence-spec/ACTION_OBJECT_SCHEMA.md` | The decisionless profile this contract feeds |
| `CONFORMANCE.md` | Observation points (test 2.1); non-conformant patterns |
| `example/` (`witness.py`, `dos.json`) | The ingest contract at example grade: declared surfaces and classes, rejection recorded, `correlation_id` required |
