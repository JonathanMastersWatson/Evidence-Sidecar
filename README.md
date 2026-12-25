# CVS — Cryptographic Verification Sidecar

**Agents: start at [`AGENT_DOORWAY.md`](AGENT_DOORWAY.md).** It is the doorway into this repository — the witness's identity, its canonicalisation profile, what is sealed, where the canon lives, and where you stop for a human ruling.

Logs are not proof.

A log is written by the system it describes, stored by the party it
describes, and can be edited by the people it may later embarrass. When
machines act faster than humans can supervise them, that is not enough
for a regulator, an insurer, a court, or a counterparty.

A CVS is an independent witness. It stands outside the systems it
watches, observes what they emit at a declared surface, and turns each
observation into a signed, hash-chained Evidence Object whose batches are
anchored on a public ledger. Anyone holding the record can verify it
without asking the operator for anything.

This repository is the commons: the specification, the conformance
suite, a runnable example, and the reference implementation of the
witness. It is licensed under Apache 2.0. Take it and build your own.

---

## What a CVS is

A CVS:

- observes events out-of-band, at surfaces declared in advance
- forms an Evidence Object for each observation and chains it to the last
- records silence as evidence: a declared surface that goes quiet past
  its threshold produces a gap marker in the chain, never a smoothed-over
  hole
- batches Evidence Objects into Merkle trees and anchors the roots
  externally
- lets a third party verify integrity, ordering, and gaps unassisted

A CVS does not:

- execute business logic
- enforce policy or approve actions
- sit in the execution path

It witnesses. If the witness fails, execution continues and the gap is
recorded (witness fail-open).

### Core properties

| Property | Requirement |
|---|---|
| Witness Fail-Open | The witness must never block execution |
| Witness-Only | Observation without enforcement authority |
| Independent Verification | Verifiable without trusting the operator |
| Selective Disclosure | Minimal, bounded evidence release |
| Detectable Gaps | Missing evidence stays observable |
| Immutable Ordering | The chain preserves sequence integrity |
| Authority Separation | The witness cannot control execution |

```text
Watched system ──emits──▶ [ CVS witness ] ──▶ Evidence Object
                                                    │
                                          hash chain / Merkle batch
                                                    │
                                          external ledger anchor
                                                    │
                                          independent verification
```

---

## The philosophy

**A disjoint witness.** The witness runs outside the systems it watches,
under its own identity and its own signing key, in its own store. It
holds no stake in what it observes and no authority over it. A witness
that shares a database, a key, or an owner's interest with the watched
system is a log with extra steps. The value of the record comes from the
absence of conflict.

**The core is the commons.** Everything needed to build, run, and check
a witness is here under Apache 2.0: the specifications, the tests, the
example, the reference code. Verifying a receipt is never a proprietary
toll.

**The wrapper is yours.** What a builder puts around the core is theirs:
hosting, retention, reporting, integrations, dashboards, billing,
support, a white-label platform. Build a business on it and keep it. One
line holds: a wrapper may be white-labelled, but the witness operator,
the receipt issuer, the signing-key identity, and the evidence provenance
may not be disguised. See
`05_COMMERCIAL_LAYER/BUILD_A_BUSINESS_AROUND_CVS.md`.

---

## CVS and 512

The relation runs one way.

**A CVS works without a 512.** It can witness any system that emits
events at a declared surface.

**A 512 requires a CVS.** A 512 commit gate decides whether an action is
allowed to become real; without an independent witness, its decisions
are only the operator's word.

512 decides. CVS witnesses. The witness never influences the decision —
if it could, it would stop being independent. See
`docs/RELATION_TO_512.md`. The `BUILDER/512_*` documents are kept here
for that reason: they describe the thing a CVS is most often asked to
witness.

---

## Build your own witness

Four things in this repository take a stranger from nothing to a working
witness.

### 1. The specifications — what to build

| Read | For |
|---|---|
| `00_INTENT/` → `07_FAILURE_MODES/` | The model, in order: intent, principles, evidence model, selective disclosure, settlement, commercial layer, industry mappings, failure modes |
| `evidence-spec/` | Evidence Object and Action Object schemas, canonicalization, coverage certificate |
| `witness-runtime/` | The witness interface, adapter contract, decisionless input, failure and gap behaviour |
| `proof-validation/` | The rules a verifier applies |
| `CONFORMANCE.md`, `ANTI_DRIFT.md`, `VERIFICATION_PROTOCOL.md`, `INTEROPERABILITY.md` | Normative. MUST and MUST NOT mean what they say |
| `CRYPTOGRAPHY.md`, `ADOPTION.md`, `docs/` | Guidance |
| `docs/CANONICAL_SOURCE.md` | Which file is the canonical source of each rule |

### 2. The example — see it run

`example/` is a minimal witness in pure Python, standard library only.

```
cd example
python3 demo.py
python3 verify.py demo-log.jsonl demo-receipts.jsonl dos.json
```

The verifier should end with `ALL CHECKS PASS`. The example declares its
own substitutions (HMAC instead of Ed25519, a JSONL file instead of a
WORM store, a printed anchor instead of a ledger submission). It teaches
the semantics; it is not a production witness. Read `example/README.md`.

### 3. The conformance suite — check your behaviour

`conformance/` turns the 16-row conformance checklist into executable
tests, plus negative tests for behaviours that must be detected.

```
pip install pytest
python3 -m pytest conformance
```

It runs against the example witness. A green run is evidence about the
example's behaviour, not a conformance claim for any deployment —
`conformance/README.md` says exactly which rows are substituted and why.
Use the tests as the model for testing your own witness.

### 4. The reference implementation — `core/`

`core/` is the production core of a working witness, in TypeScript.
It was first carried here byte-identical from the platform it was built
in (`esp-cvs` at commit `d9997f58`). It has since been changed in this
repository and is no longer identical to that commit; `CHANGELOG.md`
records the changes.

For developers, `core/` is the canonical source of how a CVS witness
behaves as built. `docs/CANONICAL_SOURCE.md` maps each rule to the file
that implements it.

| File | What it does |
|---|---|
| `canonical.ts` | Canonical serialization (profile `cvs-canonical-1`) and SHA-256 hashing |
| `evidence-id.ts` | The one construction of the Evidence Object ID and its signed payload; descriptor versions `1.0` and `1.1` |
| `chain.ts` | Forms Evidence Objects and appends them to the hash chain |
| `keys.ts` | The witness's Ed25519 attestation keypair and signing |
| `merkle.ts` | Merkle roots, inclusion proofs, proof verification |
| `batcher.ts` | Batches unanchored Evidence Objects on an interval |
| `anchor-memo.ts` | The anchor memo format: Merkle root and leaf count |
| `settlement.ts` | Anchors batch roots to the XRP Ledger; fail-open |
| `worm.ts` | Write-once enforcement on the evidence store, in the database |
| `dos.ts` | Declared Observation Surface monitor: manifests, silence, gap markers, coverage attestation |
| `dos-schema.ts` | Indexes the DOS monitor relies on |
| `action-record.ts` | Disclosure view of an Evidence Object; stored-chain verification |
| `dos.test.ts` | Integration tests for the DOS monitor (need a wrapper; see below) |
| `canonical.test.ts`, `evidence-id.test.ts`, `anchor-memo.test.ts` | Unit tests that run in this repository |
| `canonical.corpus.ts`, `test-support/` | Test corpus and a two-file test harness |
| `LICENSE.md` | Apache 2.0 marker for the core |

#### Running the core tests

Three of the core's files have no dependencies and are tested here,
with Node 22 and nothing to install:

```
node --experimental-strip-types --import ./core/test-support/register.mjs --test core/canonical.test.ts core/evidence-id.test.ts core/anchor-memo.test.ts
```

They cover the canonical serializer, the Evidence Object ID
construction for both descriptor versions, and the anchor memo format.
CI runs them on every push and pull request. The rest of `core/` needs
the seams below and is not executed in this repository.

#### What `core/` expects from you

`core/` is a core, not a package. It does not build or run on its own,
and that is stated here rather than hidden. It has named seams, and the
builder fills them:

- **A database layer** — imported as `@workspace/db`. The core expects
  it to export a Drizzle `db` handle on PostgreSQL and these tables:
  `evidenceObjectsTable`, `anchorBatchesTable`, `dosSurfacesTable`,
  `dosManifestsTable`, `cvsConfigTable` (with the row types
  `EvidenceObjectRow` and `DosSurfaceRow`). The schema is not in this
  repository; derive it from how the core reads and writes those tables
  and from `evidence-spec/`. PostgreSQL is assumed: the core uses
  advisory locks and a trigger for WORM.
- **A logger** — imported as `../logger`. A structured logger with
  `info`, `warn`, and `error`, called as `(message)` or
  `(fields, message)` in the style of pino.
- **Two npm dependencies** — `drizzle-orm` and `xrpl`.
- **An HTTP app, for the tests only** — `dos.test.ts` imports
  `../../app`. That app belongs to a wrapper and is not here; the test
  file is included as a reference for what to test, and needs your own
  app and a `DATABASE_URL` to run.
- **Environment** — `CVS_BATCH_INTERVAL_SECONDS`,
  `CVS_DOS_MONITOR_INTERVAL_SECONDS`,
  `CVS_DOS_ATTESTATION_INTERVAL_SECONDS`, `CVS_MAX_SURFACES`,
  `XRPL_NETWORK` (defaults to testnet), `XRPL_WALLET_SEED` (required for
  mainnet).

Two more honest notes:

- **Key custody.** `keys.ts` keeps the attestation private key in the
  witness's own database — software custody. The specification calls for
  HSM custody in production. Replace that module with an HSM- or
  KMS-backed signer before you rely on it.
- **Paths in `core/LICENSE.md`.** `core/LICENSE.md` is unchanged from
  its source and refers to `LICENSES/Apache-2.0.txt`
  and a root `LICENSE.md`, which are the source repository's paths. In
  this repository the licence is the root `LICENSE` file.

The conformance suite in `conformance/` runs against `example/`, not
against `core/`.

---

## Who this is for

| You are | Start here |
|---|---|
| An engineer building a witness | `example/`, then `witness-runtime/`, `evidence-spec/`, `core/` |
| A regulator or auditor | `VERIFICATION_PROTOCOL.md`, `CONFORMANCE.md` |
| A vendor or architect | `INTEROPERABILITY.md`, `ANTI_DRIFT.md` |
| An operator or platform builder | `05_COMMERCIAL_LAYER/BUILD_A_BUSINESS_AROUND_CVS.md`, `ADOPTION.md` |
| Building or evaluating a 512 | `docs/RELATION_TO_512.md`, `BUILDER/` |

---

## Repository map

| Path | Contents |
|---|---|
| `00_INTENT/` … `08_CANON/` | The numbered canon |
| `evidence-spec/`, `witness-runtime/`, `proof-validation/`, `docs/`, `diagrams/` | CVS Evidence Boundary Interface (CVS-EBI) |
| `conformance/` | Executable conformance suite |
| `example/` | Runnable example witness and verifier |
| `core/` | Reference implementation of the witness |
| `BUILDER/` | 512 documents |
| `papers/` | Lodged papers (not canon) |
| `CANON_HASHES.md`, `CHANGELOG.md` | Hash record and change history |

Many documents in this repository cite `BUILDER/CVS_ARCHITECTURE` and
`BUILDER/CVS_IMPLEMENTATION` files by name. Those files are no longer
carried here and are historical. Each document that cites them carries
a source note saying so. For how a witness behaves as built, the
canonical source is `core/`; see `docs/CANONICAL_SOURCE.md`. Where a
document and `core/` disagree, the disagreement is a defect to be
declared, and several are declared in the documents themselves (see
`evidence-spec/CANONICALIZATION.md`).

---

## Legal and regulatory posture

This repository defines technical architecture. It does not provide
legal advice, guarantee evidentiary admissibility, or replace due
process or regulatory authority. Its purpose is to strengthen evidence
integrity and independent verification.

---

## Licensing

Licensed under the Apache License, Version 2.0.

See:
- `LICENSE`
- `NOTICE`
- `LEGAL_NOTICE.md`

---

## One sentence

A CVS is an independent cryptographic witness that creates externally
verifiable evidence of machine-speed execution without ever standing in
its way — and this repository is everything you need to build one.
