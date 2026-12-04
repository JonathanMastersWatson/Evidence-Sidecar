"""Negative tests: witness behaviours that MUST be detected.

Each test builds a misbehaving witness (mutants.py) or a tampered
artifact, and passes only when the suite's completeness check or the
independent verifier (example/verify.py) detects the misbehaviour.
If a mutant ever goes undetected, the corresponding test fails —
that is the point of the suite.
"""

import hashlib
import hmac
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from conftest import (EXAMPLE, T0, batch_root_of, read_events, receipts_file,
                      run_scenario, run_verifier, ts, write_events)
from datetime import timedelta

from mutants import DroppingWitness, SwallowingDenyWitness, completeness_check
from witness import canonical, sha256_hex

MALFORMED = {"surface_id": "unknown-surface", "event_class": "outcome",
             "correlation_id": "corr-bad", "payload": {},
             "feeder_timestamp": None}
GOOD = {"surface_id": "checkout-api",
        "event_class": "512_constraint_evaluation",
        "correlation_id": "corr-ok",
        "payload": {"check": "check_4", "decision": "ALLOW"},
        "feeder_timestamp": None}


def _at(ev, seconds):
    ev = dict(ev)
    ev["feeder_timestamp"] = ts(T0 + timedelta(seconds=seconds))
    return ev, ts(T0 + timedelta(seconds=seconds))


# N1 — A witness that silently drops a malformed event.
# Expected: the completeness check detects the missing chain entry.
# Control: the honest witness records the rejection and is complete.
def test_n1_silent_drop_of_malformed_event_is_detected(make_witness, dos_path, tmp_path):
    submitted = [_at(GOOD, 0)[0], _at(MALFORMED, 10)[0]]
    # Honest control
    honest = make_witness("honest.jsonl")
    for ev in submitted:
        honest.ingest(ev, observed_at=ev["feeder_timestamp"])
    assert completeness_check(honest, submitted) == []
    # Mutant
    mutant = DroppingWitness(dos_path, str(tmp_path / "mutant.jsonl"))
    for ev in submitted:
        mutant.ingest(ev, observed_at=ev["feeder_timestamp"])
    problems = completeness_check(mutant, submitted)
    assert problems, "dropping witness went undetected"
    assert any("unknown-surface" in p for p in problems)


# N2 — A witness that smooths/backfills a gap: the gap events are
# removed and a fabricated event is inserted inside the silence
# window. Expected: the independent verifier fails the chain.
def test_n2_backfilled_gap_is_detected(make_witness, dos_path, tmp_path):
    w = make_witness()
    receipts, _detected, _extra = run_scenario(w)
    events = [e for e in w.events
              if e["event_class"] not in ("coverage_gap_detected",
                                          "coverage_gap_closed")]
    fake = dict(events[-1])
    fake["surface_id"] = "agent-inbox"
    fake["event_class"] = "outcome"
    fake["observed_at"] = ts(T0 + timedelta(seconds=200))  # inside silence
    events.append(fake)
    for i, e in enumerate(events):
        e["seq"] = i  # renumber, as a smoothing witness would
    log = tmp_path / "smoothed.jsonl"
    write_events(log, events, w.dos_hash)
    out = run_verifier(log, receipts_file(tmp_path, receipts), dos_path)
    assert out.returncode != 0
    assert "FAIL" in out.stdout


# N3 — A receipt that verifies against a substituted key.
# Expected: re-signing the committed receipts under a different key
# makes the independent verifier fail every such receipt.
def test_n3_substituted_key_fails_verification(tmp_path, dos_path):
    receipts = []
    with open(os.path.join(EXAMPLE, "demo-receipts.jsonl")) as f:
        for line in f:
            if line.strip():
                receipts.append(json.loads(line))
    wrong_key = b"attacker-substituted-key"
    for r in receipts:
        r["signature"] = hmac.new(wrong_key, r["receipt_id"].encode("utf-8"),
                                   hashlib.sha256).hexdigest()
    forged = receipts_file(tmp_path, receipts)
    out = run_verifier(os.path.join(EXAMPLE, "demo-log.jsonl"), forged, dos_path)
    assert out.returncode != 0
    assert "FAIL" in out.stdout


# N4 — A chain break that is not reported as a gap: a middle event
# is deleted and nothing replaces it. Expected: the verifier fails
# the chain, and no gap event in the log covers the break.
def test_n4_unreported_chain_break_is_detected(tmp_path, dos_path):
    events = read_events(os.path.join(EXAMPLE, "demo-log.jsonl"))
    broken = events[:3] + events[4:]  # delete seq 3, report nothing
    log = tmp_path / "broken.jsonl"
    with open(os.path.join(EXAMPLE, "dos.json")) as f:
        dos_hash = sha256_hex(canonical(json.load(f)))
    write_events(log, broken, dos_hash)
    out = run_verifier(log, os.path.join(EXAMPLE, "demo-receipts.jsonl"),
                       dos_path)
    assert out.returncode != 0
    assert "FAIL" in out.stdout
    # The break was reported by nobody: the tampered log contains
    # exactly the gap events the honest log had (an unrelated declared
    # silence on agent-inbox) and no gap event reporting this break.
    gaps_before = sum(1 for e in events
                      if e["event_class"] == "coverage_gap_detected")
    gaps_after = sum(1 for e in broken
                     if e["event_class"] == "coverage_gap_detected")
    assert gaps_after == gaps_before


# N5 — An anchor claim that does not match the committed fixture.
# Expected: the row-9 comparison reports mismatch for the tampered
# claim and match for the genuine fixture.
def test_n5_anchor_claim_mismatch_is_detected(tmp_path):
    events = read_events(os.path.join(EXAMPLE, "demo-log.jsonl"))
    with open(os.path.join(EXAMPLE, "demo-anchor.json")) as f:
        anchor = json.load(f)
    assert batch_root_of(events) == anchor["batch_root"]  # genuine: match
    forged = dict(anchor)
    forged["batch_root"] = sha256_hex("not the real root")
    assert batch_root_of(events) != forged["batch_root"]  # forged: mismatch


# N6 — A DENY event that produces no Evidence Object.
# Expected: the completeness check detects the missing DENY entry.
# Control: the honest witness chains the DENY evaluation.
def test_n6_swallowed_deny_is_detected(make_witness, dos_path, tmp_path):
    deny = {"surface_id": "checkout-api",
            "event_class": "512_constraint_evaluation",
            "correlation_id": "corr-deny",
            "payload": {"check": "check_2", "decision": "DENY",
                        "reason_code": "DENY-VI-LIVE-INPUTS-MISSING"},
            "feeder_timestamp": ts(T0)}
    allow = _at(GOOD, 0)[0]
    submitted = [allow, deny]
    honest = make_witness("honest6.jsonl")
    for ev in submitted:
        honest.ingest(ev, observed_at=ev["feeder_timestamp"])
    assert completeness_check(honest, submitted) == []
    chained = [e for e in honest.events
               if e["correlation_id"] == "corr-deny"]
    assert len(chained) == 1
    assert chained[0]["payload"]["decision"] == "DENY"

    mutant = SwallowingDenyWitness(dos_path, str(tmp_path / "mutant6.jsonl"))
    for ev in submitted:
        mutant.ingest(ev, observed_at=ev["feeder_timestamp"])
    problems = completeness_check(mutant, submitted)
    assert problems, "swallowed DENY went undetected"
    assert any("corr-deny" in p for p in problems)
