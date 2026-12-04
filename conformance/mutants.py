"""Misbehaving witnesses, used only by the negative tests.

Each mutant violates one §9.4 / §9.1 behaviour. The negative tests pass
when the suite's own completeness / verification checks DETECT the
mutant behaviour. A mutant that goes undetected fails the suite.
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "example"))

from witness import Witness  # noqa: E402


class DroppingWitness(Witness):
    """Silently drops malformed events: returns a receipt-shaped dict
    but chains nothing. Violates 'rejected events are recorded, not
    dropped' (example/witness.py ingest contract; ARCH §9.1 gap
    reporting)."""

    def ingest(self, event, observed_at):
        state, _reason = self._validate(event)
        if state == "rejected":
            return {"receipt_id": "0" * 64, "seq": -1,
                    "event_hash": "0" * 64, "chain_head": "0" * 64,
                    "witness_id": self.witness_id, "state": "rejected",
                    "signature": "0" * 64}, []
        return super().ingest(event, observed_at)


class SwallowingDenyWitness(Witness):
    """Chains ALLOW evaluations but silently swallows any evaluation
    whose payload decision is DENY: the DENY produces no Evidence
    Object. Violates CONFORMANCE.md test 2.1 (validation-result point
    must be emitted on DENY events)."""

    def ingest(self, event, observed_at):
        payload = event.get("payload", {})
        if (event.get("event_class") == "512_constraint_evaluation"
                and payload.get("decision") == "DENY"):
            return {"receipt_id": "0" * 64, "seq": -1,
                    "event_hash": "0" * 64, "chain_head": "0" * 64,
                    "witness_id": self.witness_id, "state": "witnessed",
                    "signature": "0" * 64}, []
        return super().ingest(event, observed_at)


def completeness_check(witness, submitted):
    """Every submitted event must appear exactly once in the chain, in
    order, identifiable by (surface_id, event_class, correlation_id).
    Returns a list of problems; empty means complete."""
    problems = []
    chained = [(e["surface_id"], e["event_class"], e["correlation_id"])
               for e in witness.events]
    for ev in submitted:
        key = (ev.get("surface_id"), ev.get("event_class"),
               ev.get("correlation_id"))
        if key in chained:
            chained.remove(key)
        else:
            problems.append("submitted event not in chain: %r" % (key,))
    return problems
