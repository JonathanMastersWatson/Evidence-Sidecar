# Canonical Source

Where a developer looks to find out what a CVS rule actually is.

## The rule

Developer documentation in this repository points at the canonical
source of a 512 or CVS rule. It does not restate the rule in its own
words where it can point at the source.

- **CVS — how a witness behaves as built.** The canonical source is the
  reference implementation in `core/`. Where a document in this
  repository and `core/` disagree about what a witness does, `core/` is
  what is built, and the disagreement is a defect to be declared, not
  smoothed over.
- **512 — the commit gate.** The canonical source is the 512
  repository (`github.com/JonathanMastersWatson/512`). The
  `BUILDER/512_*` documents here are carried from it.

## Historical documents

Many documents here cite `BUILDER/CVS_ARCHITECTURE_v3_5.md` and
`BUILDER/CVS_IMPLEMENTATION_v2_10.md` (also written
`CVS_ARCHITECTURE_v3.5`, `CVS_IMPLEMENTATION_v2.10`) as the canonical
CVS specification. Those documents are no longer carried in this
repository. They are historical. Section references into them (for
example `§5.2`, `§9.4`) cannot be followed from here.

Documents that cite them carry a source note at the top. The citations
themselves are left as written.

`08_CANON/` holds an earlier superseded snapshot and is unchanged.

## Index — rule to source

| Rule | Canonical source | Written specification |
|---|---|---|
| Canonical serialization, profile `cvs-canonical-1` | `core/canonical.ts` | `evidence-spec/CANONICALIZATION.md` § Profile `cvs-canonical-1` |
| Evidence Object ID, the signed payload, descriptor versions `1.0` / `1.1` | `core/evidence-id.ts` | `02_EVIDENCE_MODEL/EVIDENCE_OBJECT.md` § Reference Implementation Binding |
| Appending to the chain; reserved `cvs.` namespace | `core/chain.ts` | `02_EVIDENCE_MODEL/HASH_CHAINING.md` |
| Witness attestation (Ed25519) | `core/keys.ts` | `02_EVIDENCE_MODEL/ATTESTATION.md` |
| Merkle root, inclusion proof, proof verification | `core/merkle.ts` | `02_EVIDENCE_MODEL/HASH_CHAINING.md` § Merkle Structures |
| Batching | `core/batcher.ts` | `04_SETTLEMENT_LAYER/COST_AND_BATCHING.md` |
| Anchor memo format (root and leaf count) | `core/anchor-memo.ts` | `04_SETTLEMENT_LAYER/XRPL_PROFILE.md` § Anchor Transaction Format |
| Anchoring and ledger lookup | `core/settlement.ts` | `04_SETTLEMENT_LAYER/XRPL_PROFILE.md` |
| Write-once evidence store | `core/worm.ts` | `02_EVIDENCE_MODEL/DELETION_AND_GAPS.md` |
| Declared Observation Surface, silence and gap markers | `core/dos.ts` | `witness-runtime/FAILURE_AND_GAPS.md` |
| Disclosure view; stored-chain verification | `core/action-record.ts` | `VERIFICATION_PROTOCOL.md` |

The "written specification" column names where the rule is described.
It does not assert that the description and the source agree in every
respect.

## Status of this page

The designation of `core/` as the CVS canonical source for developer
documentation was adopted on 24 December 2026 with the commission for
the core fixes. It may be revised by the operator.
