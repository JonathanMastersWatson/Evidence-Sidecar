"""The decisionless Action Object profile (cvs-action-1.1), as tests.

Covers evidence-spec/ACTION_OBJECT_SCHEMA.md and
witness-runtime/DECISIONLESS_INPUT.md:

  P1-P3  a validator rejects an Action Object carrying `decision`,
         `invariant_result` or `invariant_id` (one test per field), and
         the receiver rejects an emission carrying one, recording it;
  P4     the worked example's hashes are recomputed here, from the
         inputs printed in the document, with this file's own hashing
         code — not asserted, and not by calling the receiver;
  P5     a multi-action run under one correlation_id, keyed by
         emission_sequence, is accepted and chained;
  P6     an identical retry returns the original receipt; a
         conflicting retry under a used (correlation_id,
         emission_sequence) pair is rejected and recorded.

Runs against the example-grade receiver in ../example/action_receiver.py.
"""

import copy
import hashlib
import json
import os
import re
import sys
import unicodedata

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(ROOT, "example"))

from action_receiver import ActionReceiver, validate_action_object  # noqa: E402

SCHEMA_DOC = os.path.join(ROOT, "evidence-spec", "ACTION_OBJECT_SCHEMA.md")
FORBIDDEN = ("decision", "invariant_result", "invariant_id")

# A Declared Observation Surface for a decisionless runtime. The example
# witness's dos.json declares only gate surfaces, so this test declares
# its own; ADAPTER_CONTRACT.md §1 names these three classes.
DOS = {"dos_version": "1", "surfaces": [
    {"surface_id": "agent-runtime-07-tools", "adapter": "https-push",
     "event_classes": ["tool_call", "model_invocation", "state_change"],
     "silence_threshold_s": 900}]}


# -- independent recomputation (does not import the receiver) ----------
def _nfc(o):
    if isinstance(o, str):
        return unicodedata.normalize("NFC", o)
    if isinstance(o, dict):
        return {_nfc(k): _nfc(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_nfc(v) for v in o]
    return o


def _can(o):
    return json.dumps(_nfc(o), sort_keys=True, separators=(",", ":"),
                      ensure_ascii=False).encode("utf-8")


def _h(b):
    return "sha256:" + hashlib.sha256(b).hexdigest()


def _doc_blocks():
    with open(SCHEMA_DOC, encoding="utf-8") as f:
        text = f.read()
    section = text[text.index("## Worked Example"):
                   text.index("## Invalid Action Object Conditions")]
    blocks = [json.loads(b) for b in re.findall(r"```json\n(.*?)```", section, re.S)]
    assert len(blocks) == 3, "worked example must print inputs and two objects"
    return blocks


def _emission(seq, **over):
    e = {"schema_version": "cvs-action-1.1",
         "surface_id": "agent-runtime-07-tools",
         "correlation_id": "corr-run-test", "emission_sequence": seq,
         "actor_id": "agent-runtime-07", "runtime_id": "agent-runtime-07-eu1",
         "action_class": "tool_call", "target_surface": "payments-api",
         "intent_hash": None}
    e.update(over)
    return e


def _receive(r, e, n):
    return r.receive(e, witness_timestamp="2026-12-04T12:00:%02d.000Z" % n,
                     monotonic_timestamp="%d.000" % (1000 + n))


@pytest.fixture()
def valid_object():
    return _doc_blocks()[2]


# -- P1-P3: one negative test per forbidden field ----------------------
def _assert_field_rejected(field, valid_object):
    assert validate_action_object(valid_object) == [], "control must be valid"
    top = copy.deepcopy(valid_object)
    top[field] = "ALLOW" if field == "decision" else "ALL_PASS"
    nested = copy.deepcopy(valid_object)
    nested["action_evidence"][field] = None
    for bad in (top, nested):
        problems = validate_action_object(bad)
        assert any("forbidden field" in p and field in p for p in problems), problems
    # The receiving side rejects the emission and records the rejection.
    r = ActionReceiver(DOS)
    rec = _receive(r, _emission(1, **{field: None}), 1)
    assert rec["state"] == "rejected" and field in rec["reason"]
    assert r.chain == [] and len(r.rejections) == 1


def test_p1_validator_rejects_decision(valid_object):
    _assert_field_rejected("decision", valid_object)


def test_p2_validator_rejects_invariant_result(valid_object):
    _assert_field_rejected("invariant_result", valid_object)


def test_p3_validator_rejects_invariant_id(valid_object):
    _assert_field_rejected("invariant_id", valid_object)


# -- P4: the worked example, recomputed --------------------------------
def test_p4_worked_example_hashes_recompute():
    inputs, o1, o2 = _doc_blocks()
    assert _h(_can(inputs["declared_intent"])) == o2["action_evidence"]["intent_hash"]
    for e, w, o in zip(inputs["emissions"], inputs["witness_assigned"], (o1, o2)):
        for f in FORBIDDEN:
            assert f not in json.dumps(o)
        assert o["schema_version"] == e["schema_version"] == "cvs-action-1.1"
        assert o["correlation"] == {"correlation_id": e["correlation_id"],
                                    "emission_sequence": e["emission_sequence"]}
        assert o["action_evidence"]["action_descriptor_hash"] == _h(_can({
            "action_class": e["action_class"], "actor_id": e["actor_id"],
            "intent_hash": e["intent_hash"], "target_surface": e["target_surface"]}))
        assert o["identity"]["action_object_id"] == _h(_can({
            "correlation_id": e["correlation_id"],
            "emission_sequence": e["emission_sequence"],
            "runtime_id": e["runtime_id"], "witness_id": w["witness_id"]}))
        assert o["temporal_evidence"]["witness_timestamp"] == w["witness_timestamp"]
        assert o["temporal_evidence"]["monotonic_timestamp"] == w["monotonic_timestamp"]
        nulled = copy.deepcopy(o)
        nulled["integrity"]["action_hash"] = None
        nulled["integrity"]["merkle_leaf_hash"] = None
        ah = _h(_can(nulled))
        assert o["integrity"]["action_hash"] == ah
        assert o["integrity"]["merkle_leaf_hash"] == _h(bytes.fromhex(ah.split(":", 1)[1]))
    assert o1["integrity"]["previous_action_hash"] is None
    assert o2["integrity"]["previous_action_hash"] == o1["integrity"]["action_hash"]
    # And the receiver's validator agrees.
    assert validate_action_object(o1) == [] and validate_action_object(o2) == []


# -- P5: multi-action run under one correlation_id ---------------------
def test_p5_multi_action_run_keyed_by_sequence_is_accepted():
    r = ActionReceiver(DOS)
    classes = ["model_invocation", "tool_call", "state_change"]
    receipts = [_receive(r, _emission(i + 1, action_class=c), i + 1)
                for i, c in enumerate(classes)]
    assert [x["state"] for x in receipts] == ["witnessed"] * 3
    assert [x["emission_sequence"] for x in receipts] == [1, 2, 3]
    assert len({x["action_object_id"] for x in receipts}) == 3
    assert len(r.chain) == 3 and r.rejections == []
    prev = None
    for obj in r.chain:
        assert validate_action_object(obj) == []
        assert obj["correlation"]["correlation_id"] == "corr-run-test"
        assert obj["integrity"]["previous_action_hash"] == prev
        prev = obj["integrity"]["action_hash"]


# -- P6: identical retry vs conflicting retry under a used pair --------
def test_p6_identical_retry_returns_receipt_conflict_is_rejected():
    r = ActionReceiver(DOS)
    first = _receive(r, _emission(1), 1)
    second = _receive(r, _emission(2, action_class="state_change"), 2)
    retry = _receive(r, _emission(2, action_class="state_change"), 3)
    assert retry == second, "identical retry must return the original receipt"
    assert len(r.chain) == 2 and r.rejections == []
    conflict = _receive(r, _emission(2, target_surface="other-api"), 4)
    assert conflict["state"] == "rejected"
    assert "conflicting content" in conflict["reason"]
    assert len(r.chain) == 2, "a conflicting retry must not create an object"
    assert len(r.rejections) == 1, "the rejection must be recorded"
    assert r.chain[1]["action_evidence"]["target_surface"] == "payments-api"
    # A different sequence under the same correlation is a new emission.
    third = _receive(r, _emission(3, target_surface="other-api"), 5)
    assert third["state"] == "witnessed" and len(r.chain) == 3
    assert first["action_object_id"] != third["action_object_id"]


# -- receiver input discipline (DECISIONLESS_INPUT.md, Rejections) -----
@pytest.mark.parametrize("bad,why", [
    (lambda e: e.update({"action_hash": "sha256:" + "0" * 64}), "witness-only"),
    (lambda e: e.update({"gap_evidence": {"gap_detected": False}}), "witness-only"),
    (lambda e: e.update({"extra": 1}), "unknown field"),
    (lambda e: e.pop("emission_sequence"), "missing field"),
    (lambda e: e.update({"schema_version": "cvs-action-1.0"}), "unsupported profile"),
    (lambda e: e.update({"emission_sequence": 0}), "emission_sequence"),
    (lambda e: e.update({"emission_sequence": "1"}), "emission_sequence"),
    (lambda e: e.update({"correlation_id": ""}), "correlation_id"),
    (lambda e: e.update({"surface_id": "undeclared"}), "undeclared surface"),
    (lambda e: e.update({"action_class": "settlement"}), "not declared"),
])
def test_receiver_rejects_and_records(bad, why):
    r = ActionReceiver(DOS)
    e = _emission(1)
    bad(e)
    rec = _receive(r, e, 1)
    assert rec["state"] == "rejected" and why in rec["reason"], rec
    assert r.chain == [] and len(r.rejections) == 1
