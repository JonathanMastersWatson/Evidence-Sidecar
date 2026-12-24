# Coverage Certificate

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

**Status: canon-track (Evidence-Sidecar).** Adopted 4 December 2026
by operator ruling — "GO (2026-12-04) — BOARDY FOLLOW-UP: CC RULINGS
ADOPTED". The rulings CC-1 to CC-12 are recorded below as this
document's decisions. Canon reconciliation with
`CVS_IMPLEMENTATION_v2.10` §4.3.3 is pending (see Relation to the
canon).

## Purpose

A Coverage Certificate is a statement a witness issues for **one
period** and **one Declared Observation Surface (DOS) version**: which
surfaces the DOS declares, what the witness recorded on them, and
where it recorded nothing. It is written for the reader who has to
price or rely on a witness's record without replaying the chain
event by event — an underwriter, an auditor, a counterparty — and it
is built so that reader can still replay the chain to check it.

It is a witness statement about a period. It claims nothing about any
decision, nothing about any action's legitimacy, and nothing about any
surface the DOS does not declare. An interval in the period in which
the witness recorded nothing appears as a gap on the certificate's
face; the certificate never smooths, fills, or omits it.

## Relation to the canon

Under CC-1, the Coverage Certificate **is** the Coverage Attestation
of `CVS_IMPLEMENTATION_v2.10` §4.3.3, in period form — the same
object, not a second artifact.

**Canon reconciliation pending.** §4.3.3 as written requires an
implementation claiming boundary completeness to emit a Coverage
Attestation carrying the DOS hash, total declared surfaces, surfaces
observed during the interval, surfaces silent beyond their threshold,
a coverage percentage, and an attestation timestamp; §16.4 tests its
`silent_surfaces` field. CC-2 and CC-5 exclude derived figures and
limit the counts to three, so this document and §4.3.3 do not yet
agree. Until a new version of `CVS_IMPLEMENTATION` reconciles §4.3.3
and §16.4 with these decisions, §4.3.3 stands as written: an
implementation claiming boundary completeness still owes the Coverage
Attestation it describes, and a Coverage Certificate alone does not
discharge that requirement. The DOS field that declares the period
(CC-4) awaits the same reconciliation, since the DOS schema is
`CVS_IMPLEMENTATION_v2.10` §4.3.2.

---

## Decisions

Adopted 4 December 2026, operator ruling.

| # | Decision |
|---|---|
| CC-1 | The certificate implements the Coverage Attestation of `CVS_IMPLEMENTATION` §4.3.3 in period form — the same object, not a second artifact. |
| CC-2 | No derived figures. No `coverage_percent`. Counts and gaps only. |
| CC-3 | The operator named is the witness operator of record for the period. |
| CC-4 | Period edges are declared in advance in the DOS, never chosen after the fact. |
| CC-5 | Three counts only — witnessed, unwitnessed, gaps — each defined by the records. |
| CC-6 | A witness outage is recorded as a gap marker with edges, on the certificate's face. |
| CC-7 | "Unwitnessed" keeps its built meaning — recorded while the purse was empty: recorded, not witnessed. |
| CC-8 | A DOS version change inside a period splits the certificate; no certificate spans a version change. |
| CC-9 | Certificates are chained and anchored like receipts. |
| CC-10 | Scope wording is the DOS text itself, quoted, never paraphrased. |
| CC-11 | On this adoption the document takes canon-track status in Evidence-Sidecar; the draft banner comes off and the adoption is recorded in the file (date, this ruling). |
| CC-12 | A gap starts at the last witnessed act before the silence. |

---

## What the certificate names

| Element | Content | Source in the records |
|---|---|---|
| DOS and version | `dos_version`, `dos_hash`, `declared_at` — one version (CC-8) | The DOS manifest and the hash the witness recorded |
| Scope | `scope_text`: the DOS text, quoted verbatim (CC-10) | The DOS manifest |
| Surfaces | Each declared `surface_id`, its event classes and silence threshold | The DOS manifest |
| Operator | The witness operator of record for the period (CC-3) | The witness's operator record |
| Attestation key | `key_id` and algorithm of the key that signs the certificate | The witness's key record |
| Period | `start`, `end`, as declared in the DOS before the period began (CC-4) | The DOS |
| Gaps | Each gap marker with both edges: surface silence, and witness outage (CC-6); the chain events that record it | The chain |
| Counts | `witnessed`, `unwitnessed`, `gaps` (CC-5) | The chain |
| Chain binding | First and last sequence, chain head, event count, batch root | The chain and its anchor record |
| Certificate chain | `previous_certificate_hash`; anchor status and transaction (CC-9) | The witness's certificate chain |

## Shape

```json
{
  "certificate_version": "cvs-coverage-certificate-1.0",
  "scope_text": "string — the DOS text, verbatim",
  "witness": {
    "witness_id": "string",
    "attestation_key": { "key_id": "string|null", "algorithm": "string" }
  },
  "operator": { "witness_operator": "string|null" },
  "dos": { "dos_version": "string", "dos_hash": "string", "declared_at": "string" },
  "period": { "start": "string|null", "end": "string|null" },
  "surfaces": [
    { "surface_id": "string", "event_classes": ["string"], "silence_threshold_s": "integer" }
  ],
  "gaps": [
    { "gap_type": "surface_silence|witness_outage", "surface_id": "string|null",
      "gap_start": "string", "detected_at": "string",
      "gap_end": "string|null", "duration_s": "integer|null", "threshold_s": "integer|null",
      "detected_event": { "seq": "integer", "event_hash": "string" },
      "closed_event": { "seq": "integer", "event_hash": "string" } }
  ],
  "counts": { "witnessed": "integer", "unwitnessed": "integer|null", "gaps": "integer" },
  "chain_binding": { "first_seq": "integer", "last_seq": "integer", "chain_head": "string",
                     "event_count": "integer", "batch_root": "string" },
  "previous_certificate_hash": "string|null",
  "anchor": { "anchor_status": "NOT_ANCHORED|PENDING|ANCHORED|FAILED|DELAYED", "anchor_tx_id": "string|null" },
  "certificate_hash": "string",
  "witness_attestation": { "signature": "string", "algorithm": "string", "key_id": "string|null" }
}
```

## Rules

1. **Records only (CC-2).** Every value is read from the DOS, the
   chain, or the anchor record. The certificate carries no derived
   figure — no percentage, no score, no rating.
2. **One DOS version, one declared period (CC-4, CC-8).** The period's
   edges are those the DOS declared before the period began. A DOS
   version change inside a period ends one certificate and begins the
   next; no certificate spans a version change.
3. **Three counts (CC-5, CC-7).** `witnessed`: acts on declared
   surfaces the witness recorded and witnessed in the period.
   `unwitnessed`: acts the witness recorded while the purse was empty
   — recorded, not witnessed. `gaps`: the number of gap markers on the
   certificate. Each is counted from the records; where the records
   cannot support a count, it is `null`, never `0`.
4. **Gaps on the face (CC-6, CC-12).** Every gap marker in the period
   appears with both edges. A surface-silence gap starts at the last
   witnessed act on that surface before the silence. A witness outage
   is a gap marker of type `witness_outage` with its own edges. A gap
   still open at the period's end appears with `gap_end: null` and
   `duration_s: null`. Nothing is smoothed, merged, or dropped.
5. **No decision content.** The certificate carries no decision, no
   invariant result, no ALLOW or DENY count, and no statement that any
   act was permitted.
6. **Declared surfaces only.** A surface absent from the DOS version
   is not covered and is not named as covered.
7. **Scope in the DOS's own words (CC-10).** `scope_text` is the DOS
   text, quoted verbatim. No coverage language is added to it,
   paraphrased from it, or placed around it on the certificate.
8. **Hash, attestation and chain (CC-9).** `certificate_hash` is the
   canonical hash (`CANONICALIZATION.md`) of the certificate with
   `certificate_hash`, `witness_attestation` and `anchor` set to
   `null`. The witness signs `certificate_hash`.
   `previous_certificate_hash` is the hash of the witness's previous
   certificate for the same DOS lineage, or `null` for the first.
   Certificates are batched and anchored as receipts are; anchoring
   updates `anchor` and changes nothing else.
9. **Checkable.** A third party holding the chain, the DOS and the
   anchor record recomputes every count, gap and binding, and the
   certificate hash. A certificate that does not recompute is not
   evidence of anything.

---

## Worked Example — built from the example witness's own records

The certificate below is built from the committed fixtures in
`example/`: `dos.json`, `demo-log.jsonl` and `demo-anchor.json`.
Every value is read or recomputed from them; nothing is added. The
example DOS declares no period (CC-4), so `period` is `null` here and
the certificate covers the whole of the committed records: it
illustrates the fields, and could not be issued as it stands.

```json
{
  "anchor": {
    "anchor_status": "NOT_ANCHORED",
    "anchor_tx_id": null
  },
  "certificate_hash": "sha256:992a98aeb1cd0b9d5c0356f769789d4d676a077ee80305e5cebfa177efd52325",
  "certificate_version": "cvs-coverage-certificate-1.0",
  "chain_binding": {
    "batch_root": "sha256:b24f3fcde45ede6bf331541b491f1d90d6f2a084de1cbba62b5370763a36dc27",
    "chain_head": "sha256:03c53f4c815cee3c5fdcefa9aa1b8f0feaa84b1df9990a53a67181b148ecae17",
    "event_count": 8,
    "first_seq": 0,
    "last_seq": 7
  },
  "counts": {
    "gaps": 1,
    "unwitnessed": null,
    "witnessed": 5
  },
  "dos": {
    "declared_at": "2026-10-06T19:30:00+00:00",
    "dos_hash": "sha256:478312623574f44840c0308e815dd414aa9476f922a8e5f391e697d590aa4fb6",
    "dos_version": "1"
  },
  "gaps": [
    {
      "closed_event": {
        "event_hash": "sha256:03c53f4c815cee3c5fdcefa9aa1b8f0feaa84b1df9990a53a67181b148ecae17",
        "seq": 7
      },
      "detected_at": "2026-10-06T19:33:30+00:00",
      "detected_event": {
        "event_hash": "sha256:33a79d7434841ca596b86932a3eb8dcdbcb6e1125315e5e3437a212cdc851d94",
        "seq": 5
      },
      "duration_s": 270,
      "gap_end": "2026-10-06T19:34:30+00:00",
      "gap_start": "2026-10-06T19:30:00+00:00",
      "gap_type": "surface_silence",
      "surface_id": "agent-inbox",
      "threshold_s": 120
    }
  ],
  "operator": {
    "witness_operator": null
  },
  "period": {
    "end": null,
    "start": null
  },
  "previous_certificate_hash": null,
  "scope_text": "Example Declared Observation Surface. Production: this manifest is hashed and the hash is anchored to a public settlement ledger. Coverage claims are valid only against this manifest.",
  "surfaces": [
    {
      "event_classes": [
        "512_constraint_evaluation",
        "outcome",
        "pulse_response"
      ],
      "silence_threshold_s": 900,
      "surface_id": "checkout-api"
    },
    {
      "event_classes": [
        "outcome",
        "settlement",
        "pulse_response"
      ],
      "silence_threshold_s": 900,
      "surface_id": "payout-rail"
    },
    {
      "event_classes": [
        "512_constraint_evaluation",
        "pulse_response"
      ],
      "silence_threshold_s": 120,
      "surface_id": "agent-inbox"
    }
  ],
  "witness": {
    "attestation_key": {
      "algorithm": "HMAC-SHA256-example",
      "key_id": null
    },
    "witness_id": "example-witness-01"
  },
  "witness_attestation": {
    "algorithm": "HMAC-SHA256-example",
    "key_id": null,
    "signature": "6bc41a66249ed2c07ac04c8c62d73b338f6affb10e7ef4691ce7d1bcba33a110"
  }
}
```

**How each value was derived:**

| Field | Derived from |
|---|---|
| `scope_text` | `dos.json`, `note`, verbatim |
| `witness.witness_id` | `demo-log.jsonl`, genesis line |
| `dos.*` | `dos.json` (`dos_version`, `declared_at`); `dos_hash` from the genesis line, matching the manifest |
| `surfaces[*]` | `dos.json` surfaces |
| `gaps[0]` | Chain seq 5 (`coverage_gap_detected`: `silent_since`, `threshold_s`, observation time) and seq 7 (`coverage_gap_closed`: observation time, `gap_duration_s` 270). `agent-inbox` had no witnessed act before the silence, so the start edge is the record's `silent_since`: the DOS declaration time, the start of observation |
| `counts.witnessed` | 5 — chain seq 0, 1, 3, 4, 6: events on declared surfaces recorded with `state: witnessed`, excluding the witness's own gap events |
| `counts.gaps` | 1 |
| `chain_binding` | `demo-anchor.json` (`chain_head`, `event_count`, `batch_root`), each checked against the chain; seq 0–7 contiguous |
| `certificate_hash` | Rule 8 |
| `witness_attestation` | HMAC-SHA256 with the example witness's local key over `certificate_hash` — the example's declared substitution for an Ed25519 signature |

**Where the example cannot support a field:**

- **`period`** — the example DOS declares no period. `null`.
- **`operator.witness_operator`** — the example records name no
  witness operator; the DOS `tenant` names the observed system's
  tenant, not the witness operator (CC-3). `null`.
- **`counts.unwitnessed`** — the example witness has no purse, so no
  act can be recorded unwitnessed. `null`, not `0`: the records cannot
  support a zero.
- **`witness.attestation_key.key_id`** — the example's key is a local
  HMAC key with no identifier. `null`.
- **`anchor`** — the example prints its anchor record and submits
  nothing; `NOT_ANCHORED`, no transaction.
- **Witness outage** — the example witness keeps no liveness record,
  so it cannot record a `witness_outage` gap marker (CC-6). None
  appears; that is a limit of the example, not a statement that no
  outage occurred.
- The example's one rejected event (chain seq 2, an undeclared
  surface) is in the chain and in `event_count`, and is in none of
  the three counts (CC-5).
