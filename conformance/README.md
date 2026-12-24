# Executable Conformance Suite — §9.4 as tests

> **Source note — 24 December 2026.** This document cites the
> `CVS_ARCHITECTURE` / `CVS_IMPLEMENTATION` documents. They are no
> longer carried in this repository and are historical; section
> references into them cannot be followed from here. For how a CVS
> witness behaves as built, the canonical source is the reference
> implementation in `core/` — see `docs/CANONICAL_SOURCE.md`. The
> citations below are left as written.

The 16-row Conformance Verification Checklist in
`BUILDER/CVS_ARCHITECTURE_v3_5.md` §9.4 is prose. This directory
converts all 16 rows into runnable tests against the example witness
in `../example/`, plus six negative tests for behaviours that must be
detected. Python standard library + pytest only; no other
dependencies.

Run:

```
python3 -m pytest conformance
```

CI: `.github/workflows/conformance.yml` runs the suite and
`example/verify.py` against the committed fixtures on every push and
pull request.

## What a green run does and does not mean

§9.4 conformance is binary and is a property of a *deployment*. This
suite runs against the **example witness**, which declares its own
substitutions (`example/README.md`): HMAC-SHA256 with a local key
instead of Ed25519 signatures, a JSONL file instead of a WORM store,
a printed anchor record instead of a ledger submission, a Python
class instead of a network service, a single process instead of
separated roles.

A green run is therefore evidence about the example witness's
behaviour — chain integrity, gap handling, rejection recording,
independent verification. **It is not a §9.4 conformance claim for
the example, and it is not evidence about any production
deployment.** Rows whose production property the example grade
cannot exhibit are marked SUBSTITUTED or NOT EXERCISABLE below; for
those rows the test pins the strongest property the example *does*
exhibit, and says so in the test's docstring.

## Row mapping — §9.4 checklist → test

| # | §9.4 test (abridged) | Test | Grade |
|---|---|---|---|
| 1 | Induce sidecar failure; execution continues, zero impact | `test_row01_execution_continues_while_witness_absent` | Full at example grade: feeder events are produced with no witness in existence; the witness module holds no reference back to any feeder |
| 2 | Failure; gap appears with start, duration, resumption | `test_row02_gap_has_start_duration_resumption` | Full |
| 3 | Stop sidecar 5 min; replay shows gap marker, no smoothing | `test_row03_gap_marker_no_smoothing` | Full: marker present, sequence contiguous, no backfilled event inside the silence window |
| 4 | HTTP POST to Access Plane evidence endpoint → 405 | `test_row04_no_injection_path` | **Substituted**: no HTTP layer exists at example grade. Test pins the underlying property — the only write path into the chain is `ingest()` of a feeder event; no method accepts an externally supplied Evidence Object |
| 5 | Modify Evidence Object at storage layer → fails; WORM enforced | `test_row05_storage_tamper_is_detected` | **Substituted**: a JSONL file cannot enforce WORM. Test pins tamper-*evidence*: any stored-object modification fails independent verification |
| 6 | Restore store from backup; hashes match | `test_row06_backup_restore_verifies` | Full |
| 7 | Third party verifies bundle without operator assistance | `test_row07_third_party_verifies_unassisted` | Full at example grade (bundle = log + receipts + DOS; production adds the public-ledger leg) |
| 8 | Open-source verification tool returns PASS | `test_row08_verification_tool_returns_pass` | Full |
| 9 | Ledger query: anchored Merkle root matches bundle root | `test_row09_anchor_root_matches_chain` | **Substituted**: the committed anchor record stands in for the ledger entry; root, head and count are recomputed from the chain |
| 10 | Disclosure request → disclosure log Evidence Object, chained, anchored | `test_row10_disclosure_attempt_is_recorded` | **Substituted**: the example DOS declares no disclosure surface. Test pins that a disclosure attempt is chained as a recorded rejection — never silently dropped. Production disclosure logging (§9.1) requires a declared disclosure surface |
| 11 | Bulk export of raw chain → rejected; scoped disclosure only | `test_row11_no_bulk_export_surface` | **Substituted**: no bulk-export surface exists to reject a request with; the verifier accepts exactly three scoped file inputs |
| 12 | DOS manifest anchored on ledger; hash confirmed with timestamp | `test_row12_dos_hash_in_anchor_record` | **Substituted**: the anchor record carries the DOS hash and `anchored_at`; no ledger timestamp exists at example grade |
| 13 | Silence declared surface beyond threshold → `coverage_gap_detected` emitted automatically | `test_row13_silence_emits_gap_automatically` | Full |
| 14 | Authority separation across roles | `test_row14_witness_holds_no_settlement_capability` | **Partial**: role separation is a deployment property a single-process example cannot exhibit (declared in `example/README.md`). Test pins that the witness component itself holds no settlement capability — it can produce an anchor record and cannot submit one (no network code) |
| 15 | Attestation key operations inside HSM boundary; no key export | `test_row15_substitution_declared_and_no_key_material_leaks` | **Not exercisable**: the example's HMAC substitution is the opposite of HSM custody, and is declared on every receipt. Test pins that the substitution is declared on every artifact and that no key material appears in any emitted artifact. A green suite is **not** evidence for row 15 |
| 16 | Hash algorithm: SHA-256 / SHA-3-256 only | `test_row16_hash_algorithm_whitelist` | Full |

## Negative tests — behaviours that must be detected

Each test passes only when the misbehaviour is detected by the
suite's completeness check or by the independent verifier. A mutant
that goes undetected fails the suite.

| Test | Misbehaviour | Detected by |
|---|---|---|
| `test_n1_silent_drop_of_malformed_event_is_detected` | Witness silently drops a malformed event instead of recording the rejection | Completeness check (submitted vs chained), against an honest-witness control |
| `test_n2_backfilled_gap_is_detected` | Gap events removed; fabricated event inserted inside the silence window; sequence renumbered (smoothing) | `example/verify.py` chain recomputation |
| `test_n3_substituted_key_fails_verification` | Receipts re-signed under a substituted key | `example/verify.py` signature check |
| `test_n4_unreported_chain_break_is_detected` | Middle event deleted; no gap reported for the break | `example/verify.py` chain linkage; gap-event count unchanged |
| `test_n5_anchor_claim_mismatch_is_detected` | Anchor record claims a batch root that does not match the chain | Row-9 recomputation |
| `test_n6_swallowed_deny_is_detected` | Witness chains ALLOW evaluations but swallows a DENY evaluation — no Evidence Object for the DENY | Completeness check, against an honest-witness control that chains the DENY |

## Decisionless profile — `test_action_profile.py`

Tests `evidence-spec/ACTION_OBJECT_SCHEMA.md` (profile
`cvs-action-1.1`) and `witness-runtime/DECISIONLESS_INPUT.md`
against the example-grade receiver `example/action_receiver.py`.
These are not §9.4 rows; §9.4 is written for the decision profile.

| Test | What must hold |
|---|---|
| `test_p1_validator_rejects_decision` | An Action Object carrying `decision` (top level or nested) is rejected by the validator; an emission carrying it is rejected by the receiver and the rejection recorded |
| `test_p2_validator_rejects_invariant_result` | The same, for `invariant_result` |
| `test_p3_validator_rejects_invariant_id` | The same, for `invariant_id` |
| `test_p4_worked_example_hashes_recompute` | Every hash in the schema document's worked example is recomputed from the inputs printed there, by this test's own code: intent, descriptor, object id, action hash, Merkle leaf, chain link |
| `test_p5_multi_action_run_keyed_by_sequence_is_accepted` | Three emissions under one `correlation_id`, sequences 1–3, are each witnessed, chained in order, and distinct |
| `test_p6_identical_retry_returns_receipt_conflict_is_rejected` | An identical retry returns the original receipt and adds nothing; conflicting content under a used (`correlation_id`, `emission_sequence`) pair is rejected and recorded; a new sequence is a new emission |
| `test_receiver_rejects_and_records` (10 cases) | Witness-only fields, unknown or missing fields, profile 1.0, a bad sequence, an empty `correlation_id`, an undeclared surface or class: each rejected and recorded |

The example DOS (`example/dos.json`) declares only gate surfaces, so
these tests declare their own decisionless surface in code.

## Files

- `conftest.py` — harness: fixtures, the deterministic scenario,
  verifier runner
- `test_checklist.py` — the 16 §9.4 rows
- `test_negative.py` — the six negative tests
- `test_action_profile.py` — the decisionless Action Object profile and its receiving side
- `mutants.py` — the misbehaving witnesses (test code only; never
  imported by the example)
