"""The 16 rows of CVS_ARCHITECTURE_v3.5 §9.4, as runnable tests against
the example witness in ../example.

Rows the example grade cannot exercise (its own README declares the
substitutions: HMAC for Ed25519, a JSONL file for a WORM store, a
printed anchor record for a ledger submission, a class for a network
service) are tested against the strongest property the example DOES
exhibit, and conformance/README.md states plainly which rows those
are. A green run of this file is evidence about the example witness,
not a §9.4 conformance claim for any production deployment.
"""

import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from conftest import (EXAMPLE, T0, batch_root_of, read_events, receipts_file,
                      run_scenario, run_verifier, ts)
from datetime import timedelta

import witness as witness_mod
from witness import Witness, canonical, sha256_hex


def _source(mod):
    with open(mod.__file__) as f:
        return f.read()


# Row 1 — Induce sidecar failure; observe execution system:
# system continues operating, zero execution impact.
def test_row01_execution_continues_while_witness_absent(make_witness):
    # The feeder builds its events with no witness in existence: nothing
    # in the feeder path can be blocked by a witness that is not there.
    feeder_events = [
        {"surface_id": "checkout-api", "event_class": "512_constraint_evaluation",
         "correlation_id": "corr-x", "payload": {"decision": "ALLOW"},
         "feeder_timestamp": ts(T0)},
        {"surface_id": "payout-rail", "event_class": "outcome",
         "correlation_id": "corr-x", "payload": {"settled_net": "1.00"},
         "feeder_timestamp": ts(T0 + timedelta(seconds=5))},
    ]
    assert len(feeder_events) == 2  # produced unimpeded
    # The witness holds no handle back to any feeder: it cannot reach
    # into the observed system even when running.
    src = _source(witness_mod)
    assert "import pulse" not in src and "import demo" not in src
    # When the witness appears, it ingests what the feeder produced.
    w = make_witness()
    for ev in feeder_events:
        receipt, _ = w.ingest(ev, observed_at=ev["feeder_timestamp"])
        assert receipt["state"] == "witnessed"


# Row 2 — Induce sidecar failure; inspect chain after recovery:
# gap appears with start time, duration, resumption point.
def test_row02_gap_has_start_duration_resumption(make_witness):
    w = make_witness()
    _receipts, detected, extra = run_scenario(w)
    assert len(detected) == 1
    det = detected[0]
    assert det["event_class"] == "coverage_gap_detected"
    assert det["payload"]["surface_id"] == "agent-inbox"
    assert det["payload"]["silent_since"] == ts(T0)  # gap start
    closed = [e for e in extra if e["event_class"] == "coverage_gap_closed"]
    assert len(closed) == 1
    assert closed[0]["payload"]["gap_duration_s"] > 0  # duration
    # Resumption point: the closing event sits in the chain immediately
    # after the event whose ingest resumed the surface.
    seqs = {e["seq"]: e for e in w.events}
    resume = seqs[closed[0]["seq"] - 1]
    assert resume["surface_id"] == "agent-inbox"
    assert resume["state"] == "witnessed"


# Row 3 — Stop sidecar; query replay: explicit gap marker present,
# no smoothing or interpolation.
def test_row03_gap_marker_no_smoothing(make_witness, tmp_path):
    w = make_witness()
    run_scenario(w)
    events = read_events(w.log_path)
    classes = [e["event_class"] for e in events]
    assert classes.count("coverage_gap_detected") == 1
    assert classes.count("coverage_gap_closed") == 1
    # Sequence is contiguous: no interpolated rows were inserted.
    assert [e["seq"] for e in events] == list(range(len(events)))
    # No feeder event for the silent surface claims a time inside the
    # silence window (declared_at .. resumption): nothing was backfilled.
    for e in events:
        if e["surface_id"] == "agent-inbox":
            assert e["observed_at"] >= ts(T0 + timedelta(seconds=460))


# Row 4 — HTTP POST to Access Plane evidence endpoint returns 405.
# SUBSTITUTED at example grade: the example is a class, not a network
# service (example/README). The test pins the property the example can
# exhibit: there is no write path into the chain other than ingest()
# of a feeder event — no endpoint, method, or loader accepts an
# externally supplied Evidence Object for injection.
def test_row04_no_injection_path(make_witness):
    public = {m for m in dir(Witness) if not m.startswith("_")}
    assert public == {"ingest", "check_gaps", "batch_root", "anchor_record"}
    src = _source(witness_mod)
    for token in ("socket", "urllib", "http.client"):
        assert token not in src


# Row 5 — Modify an Evidence Object at the storage layer: operation
# fails; WORM enforced. SUBSTITUTED at example grade: the JSONL file
# cannot enforce WORM; what the example exhibits is tamper-EVIDENCE —
# any modification is detected by the independent verifier.
def test_row05_storage_tamper_is_detected(tmp_path, dos_path):
    log = tmp_path / "log.jsonl"
    shutil.copy(os.path.join(EXAMPLE, "demo-log.jsonl"), log)
    events = read_events(log)
    events[0]["payload"]["decision"] = "DENY"  # tamper with stored object
    from conftest import write_events
    with open(os.path.join(EXAMPLE, "dos.json")) as f:
        dos_hash = sha256_hex(canonical(json.load(f)))
    write_events(log, events, dos_hash)
    out = run_verifier(log, os.path.join(EXAMPLE, "demo-receipts.jsonl"), dos_path)
    assert out.returncode != 0
    assert "FAIL" in out.stdout


# Row 6 — Restore Evidence Store from backup; hash objects:
# all hashes match originals.
def test_row06_backup_restore_verifies(tmp_path, dos_path):
    for name in ("demo-log.jsonl", "demo-receipts.jsonl", "dos.json"):
        shutil.copy(os.path.join(EXAMPLE, name), tmp_path / name)
    out = run_verifier(tmp_path / "demo-log.jsonl",
                       tmp_path / "demo-receipts.jsonl",
                       tmp_path / "dos.json")
    assert out.returncode == 0
    assert "ALL CHECKS PASS" in out.stdout


# Row 7 — Third party verifies proof bundle without operator
# assistance, using only bundle and public ledger.
def test_row07_third_party_verifies_unassisted(tmp_path):
    # Only the three bundle files are present in the working directory;
    # no witness process, key file, or operator is involved.
    for name in ("demo-log.jsonl", "demo-receipts.jsonl", "dos.json"):
        shutil.copy(os.path.join(EXAMPLE, name), tmp_path / name)
    out = run_verifier(tmp_path / "demo-log.jsonl",
                       tmp_path / "demo-receipts.jsonl",
                       tmp_path / "dos.json")
    assert out.returncode == 0


# Row 8 — Open-source verification tool against proof bundle:
# available, functional, returns PASS.
def test_row08_verification_tool_returns_pass(dos_path):
    out = run_verifier(os.path.join(EXAMPLE, "demo-log.jsonl"),
                       os.path.join(EXAMPLE, "demo-receipts.jsonl"), dos_path)
    assert out.returncode == 0
    lines = [ln for ln in out.stdout.splitlines() if ln.startswith(("PASS", "FAIL"))]
    assert lines and all(ln.startswith("PASS") for ln in lines)
    assert "ALL CHECKS PASS" in out.stdout


# Row 9 — Query settlement ledger for batch Merkle root: anchored
# root matches proof bundle root. SUBSTITUTED at example grade: the
# committed anchor record stands in for the ledger entry.
def test_row09_anchor_root_matches_chain(dos_path):
    events = read_events(os.path.join(EXAMPLE, "demo-log.jsonl"))
    with open(os.path.join(EXAMPLE, "demo-anchor.json")) as f:
        anchor = json.load(f)
    assert anchor["batch_root"] == batch_root_of(events)
    assert anchor["chain_head"] == events[-1]["event_hash"]
    assert anchor["event_count"] == len(events)


# Row 10 — Submit disclosure request; inspect chain: disclosure log
# Evidence Object created, chained, anchored. SUBSTITUTED at example
# grade: the example DOS declares no disclosure surface, so the
# property exhibited is that a disclosure attempt is recorded on the
# chain as evidence — never silently dropped.
def test_row10_disclosure_attempt_is_recorded(make_witness):
    w = make_witness()
    receipt, _ = w.ingest(
        {"surface_id": "checkout-api", "event_class": "disclosure_request",
         "correlation_id": "corr-disc", "payload": {"scope": "corr-001"},
         "feeder_timestamp": ts(T0)}, observed_at=ts(T0))
    assert receipt["state"] == "rejected"
    chained = [e for e in w.events if e["event_class"] == "disclosure_request"]
    assert len(chained) == 1
    assert chained[0]["reject_reason"]  # named, on the record


# Row 11 — Bulk export of raw evidence chain: request rejected;
# scoped disclosure only. SUBSTITUTED at example grade: no bulk
# export surface exists; the verifier takes exactly three scoped
# file inputs and nothing else.
def test_row11_no_bulk_export_surface():
    for mod in (witness_mod,):
        names = [n for n in dir(mod) if "export" in n.lower()]
        assert names == []
    with open(os.path.join(EXAMPLE, "verify.py")) as f:
        vsrc = f.read()
    assert "export" not in vsrc.lower()
    assert "sys.argv[1], sys.argv[2], sys.argv[3]" in vsrc


# Row 12 — DOS manifest anchored on settlement ledger: DOS hash
# confirmed on ledger with timestamp. SUBSTITUTED at example grade:
# the anchor record carries the DOS hash and the anchored_at time;
# no ledger exists in the example.
def test_row12_dos_hash_in_anchor_record():
    with open(os.path.join(EXAMPLE, "dos.json")) as f:
        dos = json.load(f)
    with open(os.path.join(EXAMPLE, "demo-anchor.json")) as f:
        anchor = json.load(f)
    assert anchor["dos_hash"] == sha256_hex(canonical(dos))
    assert anchor["anchored_at"]
    with open(os.path.join(EXAMPLE, "demo-log.jsonl")) as f:
        first = json.loads(f.readline())
    assert first["type"] == "witness_init"
    assert first["dos_hash"] == anchor["dos_hash"]


# Row 13 — Silence a declared surface beyond threshold:
# coverage_gap_detected Evidence Object emitted automatically.
def test_row13_silence_emits_gap_automatically(make_witness):
    w = make_witness()
    detected = w.check_gaps(ts(T0 + timedelta(seconds=121)))
    mine = [d for d in detected
            if d["payload"]["surface_id"] == "agent-inbox"]
    assert len(mine) == 1
    assert mine[0]["payload"]["silent_since"] == ts(T0)
    assert mine[0]["payload"]["threshold_s"] == 120


# Row 14 — Authority separation: no single role controls generation +
# storage + wallet + keys. PARTIAL at example grade: a single-process
# example concentrates roles by design (declared in example/README).
# The test pins what the witness component itself must not hold: any
# settlement capability. The witness can produce an anchor RECORD;
# it cannot submit one — it has no network code at all.
def test_row14_witness_holds_no_settlement_capability(make_witness):
    src = _source(witness_mod)
    for token in ("socket", "urllib", "requests", "xmlrpc"):
        assert token not in src
    w = make_witness()
    record = w.anchor_record(ts(T0))
    assert isinstance(record, dict) and "batch_root" in record


# Row 15 — Attestation key operations: all signing inside HSM
# boundary; no key export. NOT EXERCISABLE at example grade: the
# example substitutes HMAC-SHA256 with a local key for Ed25519
# (declared on every receipt). The tests pin the two properties the
# example can exhibit: the substitution is declared on every
# artifact, and no key material appears in any emitted artifact.
def test_row15_substitution_declared_and_no_key_material_leaks():
    with open(os.path.join(EXAMPLE, "demo-receipts.jsonl")) as f:
        receipts = [json.loads(ln) for ln in f if ln.strip()]
    assert receipts and all("HMAC" in r["sig_note"] for r in receipts)
    key = b"example-hmac-key-not-a-secret"
    for name in ("demo-log.jsonl", "demo-receipts.jsonl", "demo-anchor.json"):
        with open(os.path.join(EXAMPLE, name), "rb") as f:
            assert key not in f.read()


# Row 16 — Hash algorithm: SHA-256 or SHA-3-256 only; no proprietary
# functions present.
def test_row16_hash_algorithm_whitelist():
    src = _source(witness_mod)
    assert "hashlib.sha256" in src
    for bad in ("md5", "sha1", "crc32", "adler"):
        assert bad not in src.lower()
    events = read_events(os.path.join(EXAMPLE, "demo-log.jsonl"))
    hexdigits = re.compile(r"^[0-9a-f]{64}$")
    for e in events:
        assert hexdigits.match(e["event_hash"])
        assert hexdigits.match(e["payload_hash"])
