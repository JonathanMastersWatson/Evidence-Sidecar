"""Shared harness for the CVS §9.4 conformance suite.

Runs against the example witness in ../example (standard library only).
Every test builds its own witness on a temporary log; the committed demo
fixtures are used read-only where a test names them.
"""

import json
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
EXAMPLE = os.path.join(HERE, "..", "example")
sys.path.insert(0, os.path.abspath(EXAMPLE))

from witness import Witness, canonical, sha256_hex  # noqa: E402

T0 = datetime(2026, 10, 6, 19, 30, 0, tzinfo=timezone.utc)


def ts(dt):
    return dt.isoformat()


@pytest.fixture()
def dos_path():
    return os.path.join(EXAMPLE, "dos.json")


@pytest.fixture()
def make_witness(tmp_path, dos_path):
    """Factory: a fresh example Witness on a temp log."""
    def _make(name="log.jsonl"):
        return Witness(dos_path, str(tmp_path / name))
    return _make


def run_scenario(w):
    """Deterministic scenario against a fresh witness.

    Mirrors example/demo.py: an ALLOW evaluation + outcome under one
    correlation_id, a malformed event from an undeclared surface
    (rejected, recorded), silence on agent-inbox past its 120 s DOS
    threshold, then resumption (gap closes). Returns (receipts, detected).
    """
    receipts = []
    r, _ = w.ingest(
        {"surface_id": "checkout-api", "event_class": "512_constraint_evaluation",
         "correlation_id": "corr-001",
         "payload": {"check": "check_4", "decision": "ALLOW", "priced": True},
         "feeder_timestamp": ts(T0)}, observed_at=ts(T0))
    receipts.append(r)
    r, _ = w.ingest(
        {"surface_id": "payout-rail", "event_class": "outcome",
         "correlation_id": "corr-001",
         "payload": {"settled_net": "1250.00", "currency": "USD"},
         "feeder_timestamp": ts(T0 + timedelta(seconds=10))},
        observed_at=ts(T0 + timedelta(seconds=10)))
    receipts.append(r)
    r, _ = w.ingest(
        {"surface_id": "unknown-surface", "event_class": "outcome",
         "correlation_id": "corr-002", "payload": {},
         "feeder_timestamp": ts(T0 + timedelta(seconds=20))},
        observed_at=ts(T0 + timedelta(seconds=20)))
    receipts.append(r)
    detected = w.check_gaps(ts(T0 + timedelta(seconds=400)))
    r, extra = w.ingest(
        {"surface_id": "agent-inbox", "event_class": "512_constraint_evaluation",
         "correlation_id": "corr-003",
         "payload": {"check": "check_2", "decision": "ALLOW"},
         "feeder_timestamp": ts(T0 + timedelta(seconds=460))},
        observed_at=ts(T0 + timedelta(seconds=460)))
    receipts.append(r)
    return receipts, detected, extra


def run_verifier(log_path, receipts_path, dos):
    """Run example/verify.py as a subprocess; return CompletedProcess."""
    return subprocess.run(
        [sys.executable, os.path.join(EXAMPLE, "verify.py"),
         str(log_path), str(receipts_path), str(dos)],
        capture_output=True, text=True)


def read_events(log_path):
    events = []
    with open(log_path) as f:
        for line in f:
            line = line.strip()
            if line:
                obj = json.loads(line)
                if obj.get("type") != "witness_init":
                    events.append(obj)
    return events


def write_events(log_path, events, dos_hash):
    with open(log_path, "w") as f:
        f.write(canonical({"type": "witness_init",
                           "witness_id": "example-witness-01",
                           "dos_hash": dos_hash}) + "\n")
        for e in events:
            f.write(canonical(e) + "\n")


def receipts_file(tmp_path, receipts):
    p = tmp_path / "receipts.jsonl"
    with open(p, "w") as f:
        for r in receipts:
            f.write(json.dumps(r, sort_keys=True) + "\n")
    return p


def batch_root_of(events):
    return sha256_hex("\n".join(e["event_hash"] for e in events))
