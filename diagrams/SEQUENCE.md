# Sequence Diagrams

## Proposal to Decision to Evidence

```mermaid
sequenceDiagram
    participant P as Proposal Source
    participant G as 512 Commit Gate
    participant C as Commit Target
    participant W as CVS Witness
    participant S as Evidence Store

    P->>G: Submit proposal
    G->>G: Evaluate invariants (K1–K7)
    G->>C: Emit ALLOW or DENY
    G-->>W: Emit witness event (async)
    W->>W: Construct Evidence Object
    W->>W: Calculate evidence_hash
    W->>W: Sign witness_attestation (HSM)
    W->>S: Store evidence
```

---

## Honest-Null DENY — Running Gate Cannot Complete Evaluation

This sequence models gate fail-open (transparent denial): the gate
is running but cannot complete evaluation. It returns DENY and
names its reason code — the commit path remains closed and
execution does not proceed. The DENY is a decision, witnessed as a
DENY Evidence Object. No gap record is produced.

```mermaid
sequenceDiagram
    participant P as Proposal Source
    participant G as 512 Commit Gate
    participant C as Commit Target
    participant W as CVS Witness
    participant S as Evidence Store

    P->>G: Submit proposal
    G->>G: Attempt invariant evaluation
    G->>G: Evaluation cannot complete (reason code)
    G->>C: DENY (evaluation_unavailable, reason code, retry_permitted: true)
    Note over G,C: Commit path remains closed — execution does not proceed
    G-->>W: Emit witness event (async)
    W->>W: Construct DENY Evidence Object (deny_cause: evaluation_unavailable, failure_cause: reason code)
    W->>S: Store DENY evidence
    Note over W,S: Honest-null DENY is a decision — no gap record
```

---

## Dead Gate — Gate Not Running

This sequence models a gate that is not running. It issues nothing.
With no ALLOW, nothing commits: the commit path holds and records
the hold as its own act, with its cause named. That record is not a
gate DENY. The CVS sidecar records the period as a gap record.

This is distinct from witness-layer failure (see below).

```mermaid
sequenceDiagram
    participant P as Proposal Source
    participant K as Commit Path
    participant G as 512 Commit Gate
    participant C as Commit Target
    participant W as CVS Sidecar
    participant S as Evidence Store

    P->>K: Submit proposal
    K-xG: Request evaluation
    Note over G: Gate not running — issues nothing
    K->>K: No ALLOW received — hold
    K->>K: Record hold (cause: no ALLOW received / gate unavailable)
    Note over K,C: Nothing commits — the hold is not a gate DENY
    K-->>W: Emit hold record (async)
    W->>W: Construct gap record (gate_output_during_gap: deny_evaluation_unavailable — a commit-path hold)
    W->>S: Store gap record
    Note over W,S: Gap period permanently observable in evidence chain
```

---

## Witness-Layer Failure — Evidence Gap During Normal Execution

This sequence models witness-layer failure: the gate evaluated
correctly and emitted a decision, but the witness cannot write to
storage. Execution is not halted.

```mermaid
sequenceDiagram
    participant G as 512 Commit Gate
    participant C as Commit Target
    participant W as CVS Witness
    participant Q as Local Queue

    G->>C: Emit ALLOW or DENY
    G-->>W: Emit witness event (async)
    W->>W: Construct Evidence Object
    W->>Q: Attempt durable write
    Q--xW: Storage unavailable
    W->>W: Record gap evidence to local queue
    W->>Q: Queue gap evidence for retry
    Note over G,C: Execution is not halted by witness failure
    Note over W,Q: Evidence recovered on storage restoration
```

---

## Delayed Anchoring

```mermaid
sequenceDiagram
    participant W as CVS Witness
    participant M as Merkle Batcher
    participant A as Anchor Layer
    participant V as Validator

    W->>M: Emit merkle_leaf_hash
    M->>M: Build Merkle root
    M->>A: Submit anchor payload
    A--xM: Anchor delayed
    M->>W: Set anchor_status DELAYED
    W->>W: Preserve evidence object
    V->>W: Validate unanchored evidence
    Note over W,V: DELAYED status does not invalidate Evidence Object
```
