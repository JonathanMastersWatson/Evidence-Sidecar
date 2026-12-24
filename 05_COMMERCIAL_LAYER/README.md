# Commercial Layer

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

This folder defines how settlement is funded
within the Cryptographic Verification Sidecar (CVS) specification.

The canonical CVS specification is defined by:

- `BUILDER/CVS_ARCHITECTURE_v3_5.md`
- `BUILDER/CVS_IMPLEMENTATION_v2_10.md`

If conflict exists, the canonical specification governs.

The commercial layer defines funding mechanics for settlement
without altering evidence integrity.

---

## Role in the Architecture

The commercial layer:

- funds settlement operations,
- attributes anchoring costs,
- supports financial auditability.

It is structurally separated from:

- evidence generation,
- hash chaining,
- disclosure semantics,
- settlement finality.

Financial flows MUST NOT influence evidence behavior.

---

## Separation Principle

Economic models MAY vary.

However, commercial mechanisms MUST NOT:

- alter Evidence Object structure,
- modify hash chaining semantics,
- condition disclosure behavior,
- introduce execution dependencies.

Funding is external to integrity.

---

## Contents

This folder includes:

- `WALLET_MODEL.md`
- `WHO_PAYS.md`
- `ACCOUNTING_AND_TAX.md`
- `INSURANCE_ALIGNMENT.md`
- `BUILD_A_BUSINESS_AROUND_CVS.md` — guidance only
- `RECEIPTS_FOR_MACHINES.md` — evidence paper, informational
- `TAM_EVIDENCE_WITNESS_MARKET.md` — market sizing, informational

Each document addresses economic coordination,
not architectural authority.

`BUILD_A_BUSINESS_AROUND_CVS.md` explains how independent
operators may build revenue-producing wrapper services around
the Apache-licensed CVS core while preserving disjoint witness
control, receipt provenance, and independent verification.

`RECEIPTS_FOR_MACHINES.md` is the evidence case behind that
guide: independent, tamper-evident receipt infrastructure is a
progression already underway, buildable today from off-the-shelf
parts, with demand driven by regulation, risk management, and
insurance. It states its sources and its limits, and it is a
resource for anyone evaluating a wrapper business — it defines
no rules.

`TAM_EVIDENCE_WITNESS_MARKET.md` sizes that opportunity:
bottom-up TAM/SAM/SOM for independent evidence and witness
services, with every input sourced, every assumption printed,
and the unsourced gaps listed as gaps. Informational only.

---

## Normative Status

This folder is normative with respect to separation of concerns.

Commercial design choices MUST preserve:

- witness fail-open behavior,
- witness-only authority,
- structural independence of evidence.

---

## Scope Limitation

The normative commercial-layer documents:

- do not mandate pricing models,
- do not impose a single revenue structure,
- do not endorse a specific economic strategy.

They define funding boundaries only.

The separate business guide is informational. It offers optional
wrapper business models without changing those boundaries or the
canonical specification.

---

## Summary

Settlement requires funding.

Funding must remain structurally independent from evidence integrity.

Economic flows support anchoring —
they do not influence truth.
