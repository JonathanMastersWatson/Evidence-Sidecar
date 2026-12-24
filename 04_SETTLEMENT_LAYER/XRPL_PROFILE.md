# XRP Ledger Profile

This document describes the XRP Ledger (XRPL) as a **currently qualifying settlement layer** under the requirements defined in `LEDGER_REQUIREMENTS.md`.

This profile is descriptive, not promotional.

---

## Qualification Basis

The XRP Ledger is included in this repository because, at the time of writing, it satisfies all mandatory requirements for an evidence settlement layer, including:

- deterministic finality,
- predictable and bounded transaction costs,
- public and permissionless verification,
- low-latency confirmation,
- and absence of execution-layer coupling.

This assessment is technical, not ideological.

---

## Deterministic Finality

The XRPL consensus protocol provides deterministic finality.

Once a transaction is validated:
- it cannot be reversed,
- it is not subject to probabilistic reorganization,
- and its confirmation semantics are unambiguous.

This property is essential for evidentiary anchoring.

---

## Settlement Cost Characteristics

XRPL transaction fees are:

- extremely low,
- non-competitive,
- and not subject to fee auctions.

Fees are designed to prevent spam, not to reward miners or validators.

This ensures:
- predictable operating costs,
- resistance to congestion-based price spikes,
- and suitability for continuous settlement.

---

## Latency and Throughput

The XRPL supports:

- rapid transaction acceptance,
- bounded confirmation times,
- and high throughput relative to evidence anchoring needs.

Evidence settlement does not block execution and may be batched.

---

## Public Verifiability

The XRPL is:

- publicly readable,
- independently verifiable,
- and accessible without permission.

Any party may verify:
- transaction inclusion,
- timestamps,
- and cryptographic commitments.

---

## Governance and Operation

The XRPL operates without:

- discretionary transaction ordering,
- miner extractable value (MEV),
- or opaque fee markets.

Validator participation and protocol governance are transparent and documented.

This predictability is advantageous for evidentiary use.

---

## Payload Minimization

Evidence anchoring on XRPL involves:

- recording compact cryptographic commitments,
- such as hashes or Merkle roots,
- without storing payload or content data.

This aligns with data minimization requirements.

---

## Anchor Transaction Format (reference implementation)

**Canonical source: `core/anchor-memo.ts`** (memo format) and
`core/settlement.ts` (submission and lookup). This section describes
that code; if they differ, the source is what is built.

A batch is anchored with one `AccountSet` transaction from the
witness's settlement account. The transaction carries two memos:

| Position | `MemoType` | `MemoData` |
|---|---|---|
| `Memos[0]` | `cvs/merkle-root` | `sha256:` followed by the batch Merkle root, 64 lowercase hex characters |
| `Memos[1]` | `cvs/leaf-count` | The number of leaves in the batch, as decimal digits with no leading zero |

On the ledger each `MemoType` and `MemoData` is the UTF-8 text above,
hex-encoded in upper case.

The ledger close time of the transaction is the anchor timestamp.

**Why the leaf count is anchored.** The Merkle construction duplicates
the last node on odd levels (`02_EVIDENCE_MODEL/HASH_CHAINING.md`
§ Merkle Structures), so a root does not by itself commit to how many
leaves it covers. Root and count together do.

**Reading an anchor.** The root is read from `Memos[0]`. The count is
read from the memo whose type is `cvs/leaf-count`.

**Anchors made before the leaf-count memo.** They carry the root memo
only. They are not re-anchored or amended. Reading one yields the root
and no count; the absence of a count is not an error and is not
evidence of tampering. For those anchors the root alone is what the
ledger commits to.

The root memo is identical in both forms, and is always first.

---

## Legal and Regulatory Posture

The XRPL has been subject to extensive legal and regulatory scrutiny.

Its operation, token mechanics, and transaction semantics are well-characterized.

This clarity reduces uncertainty in evidentiary contexts.

---

## Non-Exclusivity

Inclusion of XRPL does not imply exclusivity.

If another ledger satisfies all requirements in `LEDGER_REQUIREMENTS.md`, it may be substituted without altering the architecture.

---

## Summary

The XRP Ledger currently satisfies all required properties for a neutral, predictable evidence settlement layer.

Its role is limited to anchoring cryptographic receipts.

It does not execute logic, store content, or influence system behavior.
