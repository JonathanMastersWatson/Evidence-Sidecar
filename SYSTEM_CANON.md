# SYSTEM CANON — 512 · CVS · Schema PRIME

```
document:        SYSTEM_CANON
document_slug:   system-canon-512-cvs-schema-prime
status:          canonical (adopted 2026-12-25)
carried:         identically in the 512 repository, the Evidence-Sidecar repository, and the schema-prime/core repository — same words, same hash; verify this copy against the record filed in each home
operator:        Jonathan Watson
licence:         the licence of the repository carrying this copy
```

## 1. What this document is

This is the system's record of itself: provenance, not function. It states what the three parts are, what stands as the record of each, where each record lives, how the record came to stand, and what the seal covers. It defines no behaviour. How the gate decides is stated in the 512 canon; how the witness forms evidence is stated in the CVS canon; what the schema's fields are is stated in Schema PRIME itself. This document points at function, never restates it. Where this document and a part's own canon disagree, the part's canon governs its function and the disagreement is a defect to be declared, not smoothed over.

This file is carried identically in all three repositories. A copy whose hash differs from the hash filed in a repository's record is not this document, wherever it was found.

## 2. The three parts, as a matter of record

512 — the decision layer. Repository: `github.com/JonathanMastersWatson/512`. 512 is an execution-boundary framework: a Commit Gate that enforces pre-committed constraints before irreversible state change. Its kernel of record is identified by one hash, and only one: `7b08c024b77a24830c15e7952d6e54bed383aa960f4c74a71ff95ce51f4d80f5`, the SHA-256 of the padded kernel text filed at `00_PROOFS/512_KERNEL_PADDED_SHA256.md` in the 512 repository. The live kernel line is 512-kernel/1.3.3; the archive kernel of record is 512-kernel/1.4.1. Any other number presented as the kernel's identity is a build fingerprint, internal to the code's self-check, and is not an identity.

CVS — the Cryptographic Verification Sidecar, the witness layer. Repository: `github.com/JonathanMastersWatson/Evidence-Sidecar`. CVS observes execution boundaries and forms signed, hash-chained, ledger-anchored evidence of what occurred. It decides nothing. CVS has no single hash and none may be invented for it: its identities are per-object, the hash of the exact bytes each receipt measured. Its canonicalisation profile of record is `cvs-canonical-1`. A CVS may witness any execution boundary, with or without a 512 gate; the two systems are complementary, and neither requires the other.

Schema PRIME — the object schema. Repository: `github.com/schema-prime/core`, file `core.v5.json`. The version of record is 5.2.0 (`urn:cko:core:5.2.0`, tagged v5.2.0 on 2026-12-15), identified by its published pin: SHA-256 `009feca982fc1909049dc868a40f90026d0d6c32242a250b5a419f365805f435`, filed in that repository's `MANIFEST.md`. The schema is fetched from its source of record and verified against the pin before use; it is never forked or edited inside a consumer project.

## 3. The one defined term

**Execution boundary.** The execution boundary — also called the commit boundary; the two names name the same thing — is the precise point in any system that acts at which a proposed action becomes an irreversible state change. Before the boundary, actions are proposals. After it, they are facts. An execution boundary can be anything — any system or mechanism where acts occur — and it exists whether or not anything governs it or witnesses it. A 512 Commit Gate sits at the boundary and enforces pre-committed constraints before the crossing, so that no act crosses unjudged. The Cryptographic Verification Sidecar (CVS) sits alongside the boundary and witnesses the crossing. Neither the gate nor the witness creates the boundary: it is there because the system acts.

This definition is also carried as a standalone file, `EXECUTION_BOUNDARY.md`, identically in all three repositories (SHA-256 `ce3a0eba1da9f1d805617391a75c67608c5de3010f334f1dca238ef2a7d067a7`). The two carryings are the same words; if they are ever found to differ, that is a discrepancy to declare, not to settle silently.

## 4. The inventory of record

The canon of 512 of record: `512_ARCHITECTURE_v4_2.md`, `512_IMPLEMENTATION_v3_7.md`, and `512_CVS_ENTERPRISE_v1_4.md`, carried in `BUILDERS/` in the 512 repository. The canon of CVS of record: `CVS_CANON.md`, version CVS_CANON v1 (SHA-256 `71619f788d18b8e0a8cb416582dd221201cc2b20f04c745b1af2eb906be36b59`), at the root of the Evidence-Sidecar repository. The schema of record: Schema PRIME `core.v5.json` v5.2.0, at the pin stated in §2. The definition of record: `EXECUTION_BOUNDARY.md`, at the hash stated in §3.

Each repository's doorway of record is its `AGENT_DOORWAY.md`, adopted 2026-12-25: in 512, SHA-256 `266afc913b2ea9ec9430e54438260cd0e9f9255b351d4107fa55c5987c44b339`; in Evidence-Sidecar, SHA-256 `7b1d4406bd192f590ecf52e9c9a7c23502ac23e0c41fb1b4649ca88b78e83cb9`; in schema-prime/core, SHA-256 `79d5df648493a29e0ea4d058fdce0bebcda3e2044fb0490af2a963947eee14c3`. Each doorway is the first file an agent reads in its repository; each names the other two, so any one door discovers the whole system.

The papers of record are the Machine Speed Papers, in `github.com/JonathanMastersWatson/machine-speed-papers` — Papers 01 to 07, Paper 07 ("What the Record Can Prove," 2026-12-04) also carried in the 512 and Evidence-Sidecar repositories as a reference copy, not canon.

## 5. Lineage

The Evidence-Sidecar repository's first commit is dated 17 December 2025; its priority record is `CANONICAL_COMMITMENT.md` at its root. The 512 repository's genesis commit is dated 28 December 2025 (`4f5bc5de1dd1dc1d69cd173a9e43a954af0da16d`). The CVS architecture was publicly committed in December 2025 and its Apache 2.0 licence formally declared on 28 February 2026. Schema PRIME's version of record was tagged on 15 December 2026. The genesis date of the schema-prime/core repository is not stated in this canon; it stands in that repository's own history.

The CVS canon of record supersedes a two-text arrangement — `CVS_ARCHITECTURE_v3_5.md` (SHA-256 `75997138bd84782c265cac86abbc12306abb0add59ca53bb0057bd970986f913`) and `CVS_IMPLEMENTATION_v2_10.md` (SHA-256 `ea208160ce803f248f6ccc59bf13c16e26055e92da68dc75712b22fcbe8f32fc`) — removed from the Evidence-Sidecar tree by a prune on 16 December 2026, acknowledged in that repository's README, and standing unedited in git history. The consolidated canon was adopted by the operator on 25 December 2026 as their successor. The superseded texts are never edited.

On 24 December 2026 the one-hash act closed the last identity defect in the record: the 512 kernel's receipts had carried the code's own build fingerprint where the kernel's identity hash belonged. The operator ruled that the handshake must point to the one correct hash only; kernel 1.3.3 (live) and 1.4.1 (record) were cut under that ruling, PRIME's pin and the handshake service were cut over in one sitting, and both sides verified live the same day. The episode is recorded at `00_PROOFS/PROVENANCE_EPISODE_RECORD_2026-12-24.md` in the 512 repository.

## 6. Rulings of record

The following rulings constitute the system as it stands. Each is recorded with its date; the reasoning stands in the documents named in the parts' own canons and doorways. The Three-Way Mirror (adopted 24 December 2026): 512 and CVS are one system; every rule must agree as Written, Built, and Deployed, and a disagreement is a named discrepancy, never smoothed; no commission without a citation; no build without a conformance return. Transparent denial (26 November 2026): a gate that cannot complete evaluation returns an honest-null DENY naming the failed check; "fails closed" is never written of the gate, and a dead gate issues nothing. The Coverage Certificate decisions CC-1 to CC-12 (adopted 4 December 2026): a per-period certificate of counts and gaps only, no derived figures and no coverage percentage, ever. The one-hash ruling (24 December 2026): §5. The independence rulings (25 December 2026): a CVS may witness any execution boundary, with or without a 512 gate; the witness's operator of record is never the platform it witnesses for. The doorway adoptions (25 December 2026): §4.

## 7. What the seal covers, and what stands declared outside it

The seal covers the three repositories and the Machine Speed Papers as they stand at the seal date, with their records as filed. The following stand declared at the date of this canon, named so the seal is read honestly. They are carried in full in the parts' own canons and doorways; this section names them, it does not settle them.

The archive kernel (1.4.1) verifies a live record's identity and integrity; full validation of a live-line record waits on a form difference between the two kernel lines' field definitions, declared in the 512 doorway. The reference witness signs under software key custody as built; the custody the CVS canon's verifiability argument leans on — HSM custody — is not met by the reference witness, does not block the seal, and gates any reliance pilot. Anchoring as built runs on the XRP Ledger testnet; mainnet anchoring has never run. Schema PRIME v5.2.0 is tagged and pin-verified but not yet anchored; its manifest ledger columns stand pending, and anchoring is the steward's act. The live witness has no declared operator of record; its identity stands as a declared gap until the witness has its own operator, who cannot be Verified Exchange. The Coverage Certificate is adopted as a design and specified; it is not built, and the CVS_IMPLEMENTATION §4.3.3 text it reconciles against stands superseded in substance by CC-2 and CC-5 and carried as an open item in the CVS canon.

## 8. Amendment

This canon is amended by a new version, adopted by the operator, carried identically into all three repositories in one act, with the predecessor marked superseded and never edited. A copy amended in one home only is not amended; it is a discrepancy, and §1 governs what happens next.
