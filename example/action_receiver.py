#!/usr/bin/env python3
"""Example decisionless receiver. Standard library only.

Implements witness-runtime/DECISIONLESS_INPUT.md at example grade: it
receives Action emissions from a platform with no gate in the path and
constructs Action Objects per evidence-spec/ACTION_OBJECT_SCHEMA.md
(profile cvs-action-1.1).

Example-grade substitutions (labeled wherever they appear):
  - HMAC-SHA256 with a local key instead of an Ed25519 witness attestation
  - in-memory chain instead of a WORM store
  - anchor_status stays NOT_ANCHORED: nothing is submitted to a ledger

It never executes application logic and never originates traffic. Its
only inbound door is receive().
"""

import hashlib
import hmac
import json
import unicodedata

PROFILE = "cvs-action-1.1"
CONTRACT = "cvs-action-input/1"

# Exactly the emitter-asserted fields of the profile, plus the DOS
# surface_id the Adapter Contract requires on every emission.
INPUT_FIELDS = {
    "schema_version", "surface_id", "correlation_id", "emission_sequence",
    "actor_id", "runtime_id", "action_class", "target_surface", "intent_hash",
}
# Fields that would assert a decision. Forbidden at any depth.
FORBIDDEN = {"decision", "invariant_result", "invariant_id"}
# Fields only the witness may set. An emitter that supplies one is
# originating witness evidence (ADAPTER_CONTRACT.md §6).
WITNESS_FIELDS = {
    "action_object_id", "witness_id", "action_descriptor_hash",
    "monotonic_timestamp", "witness_timestamp", "anchor_timestamp",
    "action_hash", "previous_action_hash", "merkle_leaf_hash",
    "witness_attestation", "witness_metadata", "gap_evidence",
    "witness_version", "hash_algorithm", "anchor_status",
}


def _nfc(obj):
    if isinstance(obj, str):
        return unicodedata.normalize("NFC", obj)
    if isinstance(obj, dict):
        return {_nfc(k): _nfc(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_nfc(v) for v in obj]
    return obj


def canonical(obj) -> bytes:
    """CANONICALIZATION.md: UTF-8, sorted keys, no whitespace, NFC."""
    return json.dumps(_nfc(obj), sort_keys=True, separators=(",", ":"),
                      ensure_ascii=False).encode("utf-8")


def h(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def find_forbidden(obj, path=""):
    """Every path at which a forbidden field appears, at any depth."""
    hits = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            p = path + "." + k if path else k
            if k in FORBIDDEN:
                hits.append(p)
            hits.extend(find_forbidden(v, p))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            hits.extend(find_forbidden(v, "%s[%d]" % (path, i)))
    return hits


def descriptor_hash(e):
    return h(canonical({"action_class": e["action_class"],
                        "actor_id": e["actor_id"],
                        "intent_hash": e["intent_hash"],
                        "target_surface": e["target_surface"]}))


def action_object_id(e, witness_id):
    return h(canonical({"correlation_id": e["correlation_id"],
                        "emission_sequence": e["emission_sequence"],
                        "runtime_id": e["runtime_id"],
                        "witness_id": witness_id}))


def seal(obj):
    """Departure 3: null action_hash and merkle_leaf_hash, hash, insert;
    merkle_leaf_hash = SHA-256 over the 32 raw bytes of the action_hash digest."""
    obj["integrity"]["action_hash"] = None
    obj["integrity"]["merkle_leaf_hash"] = None
    ah = h(canonical(obj))
    obj["integrity"]["action_hash"] = ah
    obj["integrity"]["merkle_leaf_hash"] = h(bytes.fromhex(ah.split(":", 1)[1]))
    return obj


class ActionReceiver:
    def __init__(self, dos, witness_id="example-witness-01",
                 key=b"example-hmac-key-not-a-secret",
                 key_id="example-hmac-key"):
        self.witness_id = witness_id
        self.key = key
        self.key_id = key_id
        self.surfaces = {s["surface_id"]: s for s in dos["surfaces"]}
        self.chain = []          # Action Objects, in witness order
        self.by_key = {}         # (correlation_id, emission_sequence) -> (content, receipt)
        self.rejections = []     # recorded, never dropped

    # -- validation ----------------------------------------------------
    def _validate(self, e):
        if not isinstance(e, dict):
            return "emission is not an object"
        hits = find_forbidden(e)
        if hits:
            return "decision-bearing field present: " + ", ".join(sorted(hits))
        supplied_witness = sorted(set(e) & WITNESS_FIELDS)
        if supplied_witness:
            return "witness-only field supplied by emitter: " + ", ".join(supplied_witness)
        unknown = sorted(set(e) - INPUT_FIELDS)
        if unknown:
            return "unknown field: " + ", ".join(unknown)
        missing = sorted(INPUT_FIELDS - set(e))
        if missing:
            return "missing field: " + ", ".join(missing)
        if e["schema_version"] != PROFILE:
            return "unsupported profile: %r" % (e["schema_version"],)
        if not e["correlation_id"]:
            return "missing correlation_id"
        seq = e["emission_sequence"]
        if type(seq) is not int or seq < 1:
            return "emission_sequence must be an integer >= 1"
        sid = e["surface_id"]
        if sid not in self.surfaces:
            return "undeclared surface: %r" % (sid,)
        if e["action_class"] not in self.surfaces[sid]["event_classes"]:
            return "action class %r not declared for surface %r" % (e["action_class"], sid)
        return None

    def _reject(self, e, reason, observed_at):
        rec = {"state": "rejected", "contract_version": CONTRACT,
               "reason": reason, "observed_at": observed_at,
               "emission_hash": h(canonical(e)) if isinstance(e, dict) else None}
        self.rejections.append(rec)
        return rec

    # -- the only inbound door ------------------------------------------
    def receive(self, e, witness_timestamp, monotonic_timestamp):
        reason = self._validate(e)
        if reason:
            return self._reject(e, reason, witness_timestamp)
        key = (e["correlation_id"], e["emission_sequence"])
        content = canonical(e)
        if key in self.by_key:
            prior_content, prior_receipt = self.by_key[key]
            if prior_content == content:
                return prior_receipt            # identical retry: original receipt
            return self._reject(e, "conflicting content under used (correlation_id, "
                                "emission_sequence) %r" % (key,), witness_timestamp)
        prev = self.chain[-1]["integrity"]["action_hash"] if self.chain else None
        aid = action_object_id(e, self.witness_id)
        sig = hmac.new(self.key, aid.encode("utf-8"), hashlib.sha256).hexdigest()
        obj = {
            "schema_version": PROFILE,
            "identity": {"action_object_id": aid, "actor_id": e["actor_id"],
                         "runtime_id": e["runtime_id"], "witness_id": self.witness_id},
            "action_evidence": {"action_class": e["action_class"],
                                "target_surface": e["target_surface"],
                                "intent_hash": e["intent_hash"],
                                "action_descriptor_hash": descriptor_hash(e)},
            "correlation": {"correlation_id": e["correlation_id"],
                            "emission_sequence": e["emission_sequence"]},
            "temporal_evidence": {"monotonic_timestamp": monotonic_timestamp,
                                  "witness_timestamp": witness_timestamp,
                                  "anchor_timestamp": None},
            "integrity": {"action_hash": None, "previous_action_hash": prev,
                          "merkle_leaf_hash": None,
                          "witness_attestation": {"signature": sig,
                                                  "algorithm": "HMAC-SHA256-example",
                                                  "key_id": self.key_id}},
            "witness_metadata": {"witness_version": "example-action-receiver/1",
                                 "hash_algorithm": "SHA-256",
                                 "anchor_status": "NOT_ANCHORED"},
            "gap_evidence": {"gap_detected": False, "gap_reason": None,
                             "gap_start": None, "gap_end": None},
        }
        seal(obj)
        self.chain.append(obj)
        receipt = {"state": "witnessed", "contract_version": CONTRACT,
                   "correlation_id": e["correlation_id"],
                   "emission_sequence": e["emission_sequence"],
                   "action_object_id": aid,
                   "action_hash": obj["integrity"]["action_hash"],
                   "anchor_tx_id": None,
                   "witness_attestation": dict(obj["integrity"]["witness_attestation"]),
                   "sig_note": "example-grade HMAC-SHA256; production uses Ed25519"}
        self.by_key[key] = (content, receipt)
        return receipt


# -- object-level validator (ACTION_OBJECT_SCHEMA.md, Invalid Action Object Conditions)
SHAPE = {
    "schema_version": None,
    "identity": {"action_object_id", "actor_id", "runtime_id", "witness_id"},
    "action_evidence": {"action_class", "target_surface", "intent_hash",
                        "action_descriptor_hash"},
    "correlation": {"correlation_id", "emission_sequence"},
    "temporal_evidence": {"monotonic_timestamp", "witness_timestamp",
                          "anchor_timestamp"},
    "integrity": {"action_hash", "previous_action_hash", "merkle_leaf_hash",
                  "witness_attestation"},
    "witness_metadata": {"witness_version", "hash_algorithm", "anchor_status"},
    "gap_evidence": {"gap_detected", "gap_reason", "gap_start", "gap_end"},
}


def validate_action_object(obj):
    """Problems with an Action Object; an empty list means valid.
    The signature is not checked here (key custody is out of scope)."""
    problems = ["forbidden field: " + p for p in find_forbidden(obj)]
    if not isinstance(obj, dict):
        return problems + ["not an object"]
    for k, fields in SHAPE.items():
        if k not in obj:
            problems.append("missing: " + k)
            continue
        if fields is not None:
            if not isinstance(obj[k], dict):
                problems.append("not an object: " + k)
                continue
            for f in sorted(fields - set(obj[k])):
                problems.append("missing: %s.%s" % (k, f))
    if problems:
        return problems
    if obj["schema_version"] != PROFILE:
        problems.append("unsupported profile: %r" % (obj["schema_version"],))
    seq = obj["correlation"]["emission_sequence"]
    if type(seq) is not int or seq < 1:
        problems.append("emission_sequence must be an integer >= 1")
    copy = json.loads(json.dumps(obj))
    claimed = copy["integrity"]["action_hash"]
    claimed_leaf = copy["integrity"]["merkle_leaf_hash"]
    seal(copy)
    if copy["integrity"]["action_hash"] != claimed:
        problems.append("action_hash does not recompute")
    elif copy["integrity"]["merkle_leaf_hash"] != claimed_leaf:
        problems.append("merkle_leaf_hash does not recompute")
    return problems
