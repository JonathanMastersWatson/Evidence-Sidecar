# Red-Team Report — Evidence-Sidecar

**Date:** 2026-12-04 · **Branch:** `redteam/2026-12-04` · **Base:** `main` at `4d197ba6`

Findings only. No normative text was edited to produce this report.
Every finding names the file and line a hostile reviewer will quote,
what they will say, and the smallest honest fix. Where the repo
already discloses a problem in its own text, the finding says so —
disclosure lowers severity; it does not close the finding, because a
hostile reviewer quotes the claim, not the footnote.

Severity: **High** = undermines a conformance or verifiability claim
as built · **Medium** = a claim a reader cannot check from this
repo, or an unqualified claim the repo elsewhere qualifies ·
**Low** = local wording, typography, or peripheral documents.

---

## RT-01 — HSM custody: the conformance bar requires what the only reference witness does not have

**Severity: High**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:265` — the signing sequence
  produces `witness_attestation = ECDSA_sign(evidence_object_id,
  private_key_HSM)`.
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:285` — verifiability "rests on
  three properties that hold simultaneously. First, **HSM
  custody**…"
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:554` — §9.1: attestation
  private keys **MUST** be stored in FIPS 140-2 Level 2 or higher
  HSMs; signing **MUST** occur inside the HSM.
- `BUILDER/CVS_ARCHITECTURE_v3_4.md` §9.4, row 15 — conformance
  requires "all signing operations logged inside HSM boundary; no
  key export", and conformance is binary: one failed row is
  non-conformance.
- `BUILDER/CVS_IMPLEMENTATION_v2_9.md:1004-1017` — §9.3 states the
  HSM design, then records the divergence: ESP-CVS, the reference
  witness, holds its Ed25519 key in **software custody** in its own
  database.
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:287` — the same divergence,
  disclosed in §3.5, with the carry "ESP key custody — HSM/KMS".

**What a hostile reviewer says:** "Your checklist is binary and
your row 15 requires HSM custody. Your only reference witness signs
from a database. By your own rule your reference implementation is
non-conformant — yet nowhere do the documents say that sentence.
The verifiability argument of §3.5 'rests on' a property the
reference build does not have."

**Smallest honest fix:** the divergence is already disclosed in
both documents (that is why this is High, not Critical). What is
missing is the consequence, stated once, in the conformance
context: a sentence in §9.4's framing (next canon version) stating
that the reference witness does not currently pass row 15. The
substantive fix is the named carry — HSM/KMS custody in ESP —
which is a build task, not a document task.

## RT-02 — The implementation's attack sections state HSM and WORM as built facts

**Severity: Medium**

- `BUILDER/CVS_IMPLEMENTATION_v2_9.md:1041` — "The attacker cannot
  alter existing evidence (WORM storage), cannot sign false
  evidence (private key in HSM), and cannot backdate evidence…"
- `BUILDER/CVS_IMPLEMENTATION_v2_9.md:1722` — "Evidence Objects
  must be signed by the attestation key held in the HSM."
- Against `BUILDER/CVS_IMPLEMENTATION_v2_9.md:1017` — the same
  document's §9.3 divergence note: the reference witness meets
  neither property as built.

**What a hostile reviewer says:** "§9.3 admits the key is in a
database; §10 and the §17 summary argue attack resistance from the
HSM the build doesn't have. A reader who skips §9.3 — an
underwriter's reviewer skims exactly this way — takes away a
security property that does not exist."

**Smallest honest fix:** qualify the two passages as design
properties ("in a conforming deployment…") in the next canon
version. No requirement changes; the claims simply stop describing
the reference build.

## RT-03 — XRPL mainnet has never run, while §3.4 states mainnet-grade properties in the present tense

**Severity: Medium**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:237` — "The XRP Ledger
  satisfies all mandatory settlement layer requirements —
  deterministic finality, predictable cost below $0.000025 per
  transaction, public verifiability…"
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:239` — the status note
  directly beneath: the reference witness's default network is
  **testnet**; mainnet "has not been run"; the recorded anchors
  have no complete transaction identifier, "so XRPL anchoring by
  the reference witness is evidence pending."

**What a hostile reviewer says:** "The property sentence reads as
an observation about a running system. Two lines later the
document admits the system has only ever run on testnet and
cannot produce a single complete mainnet — or even testnet —
transaction ID for its anchors. Which sentence is the claim?"

**Smallest honest fix:** the disclosure exists; reframe :237's
sentence as a requirements statement (a qualifying ledger must
exhibit…) rather than a satisfaction statement, in the next canon
version. The substantive fix is one mainnet anchor with a complete
`anchor_tx_id` committed as a fixture.

## RT-04 — Federation: an endpoint of unverified depth carries a canonical-pattern narrative

**Severity: Medium**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:366-374` — §5.4 describes
  custody transfer as "the canonical cross-organization pattern",
  concluding "Liability is determined by the evidence — not by
  trust…", then the status note at :372: ESP-CVS "exposes a
  federation endpoint… Its depth is unverified."
- `BUILDER/CVS_IMPLEMENTATION_v2_9.md` §7.3 — the federation
  directory remains design (no reference behaviour is recorded for
  it in the as-built status notes).

**What a hostile reviewer says:** "The one federation surface that
exists is an endpoint nobody has verified does anything. The
section's rhetoric — liability determined by evidence across
organizations — describes a capability with zero demonstrated
instances."

**Smallest honest fix:** none needed in the section's normative
content; the status note is already adjacent. The honest gap is
evidentiary: one cross-organization verification between two
independent implementations, recorded, closes it. Until then the
pattern is a design claim and should be cited as one.

## RT-05 — Conformance statements depend on documents outside this repo

**Severity: Medium**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:58` — the **CVS
  Interoperability Specification v1.0** "defines portable Evidence
  Object serialization, cross-organization verification workflows,
  federation directory models… Interoperability conformance is
  defined there."
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:350` — mutual verifiability
  holds "provided both are conformant with the CVS
  Interoperability Specification v1.0" — a document that is not in
  this repository.
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:643` — Document Control lists
  it as a normative dependency.
- `CONFORMANCE.md:236` — conformance test 2.1 turns on
  "honest-null DENY" and dead-gate `gap_record` semantics defined
  in the 512 repository's I6 elaboration, not in this repo.
- `witness-runtime/WITNESS_INTERFACE.md:187` and
  `evidence-spec/EVIDENCE_OBJECT_SCHEMA.md:362` — normative
  references to `512-core/KERNEL/I6_CONSTITUTIONAL_ELABORATION.md`
  (512 repository).

**What a hostile reviewer says:** "I cannot check your conformance
claims from your repository. The interoperability spec that
defines your central portability claim isn't here; the DENY
semantics your checklist tests live in a different repo. 'Verify
it yourself' stops at your own front door."

**Smallest honest fix:** vendor the Interoperability Specification
into this repo (or cite it by repository and commit, the way
§6.2 cites the milestone report), and state in `CONFORMANCE.md`
that test 2.1's gate semantics are defined externally in the 512
repo. No claim needs to change; its checkability does.

## RT-06 — Sea-trial figures with no fixture in this repo

**Severity: Medium**

- `BUILDER/CVS_IMPLEMENTATION_v2_9.md:763-772` — the 25 November
  2026 run table (receipt identifiers, $1.20 obligations, witness
  envelope hashes) and "the platform's witness audit for the
  channel read 63 matched, 0 UNPROVEN".
- The same passage attributes the figures to the operator's
  milestone report of 2026-11-25 in the **VEX-VEM-VKO** repository
  (commit `6a5e34a`) and states "they are not a test result of this
  document". No fixture, audit export, or log in **this** repo
  stands behind any of the numbers.

**What a hostile reviewer says:** "Your one concrete operational
result — 63 matched, 0 unproven — is a number quoted from your own
report in another private repo. From this repository it is
unfalsifiable. Attribution is not evidence."

**Smallest honest fix:** commit the audit export (or a redacted
fixture of it) behind the table, the way `example/` commits its
demo outputs. The attribution already present is the floor, not
the fix.

## RT-07 — Cost figures in the abstract and conclusion carry no illustrative mark

**Severity: Medium**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:81` — the Abstract:
  "Settlement anchoring costs approximately $1.08 per month at
  60-second intervals."
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:117` — "costing $0.000025 per
  transaction and impossible to backdate."
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:229` — "$1.08 per month for
  43,200 anchors. At 30-second batching, $2.16 per month." The
  sentence's `*(illustrative)` mark appears only after the third
  figure ($6.48).
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:237` — "predictable cost below
  $0.000025 per transaction".
- `BUILDER/CVS_ARCHITECTURE_v3_4.md:618` — the Conclusion: "at a
  cost of approximately $1–2 per month."

The document's own convention marks illustrative figures
(`§3.1`, `§3.3`, `§6.5`, `§7.2` carry the mark). The two most
quoted locations in the document — its first paragraph and its
conclusion — state figures without it, and the reference witness's
anchoring is, per RT-03, evidence pending on testnet: no run in
this repo's record supports a live monthly cost at all.

**What a hostile reviewer says:** "The body marks its numbers
illustrative; the abstract and conclusion — the parts anyone
actually reads — present the same numbers as the cost of the
system. That is the document's disclaimer discipline applied
exactly where it matters least."

**Smallest honest fix:** mark the figures illustrative at :81,
:117, :229 (all three), :237 and :618, or strike the figures from
the abstract and conclusion, in the next canon version.

## RT-08 — A suspiciously precise volume figure with no source

**Severity: Low**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:229` — "A trading firm
  capturing 31,247 events in a contested 5-second window settles
  that entire window's evidence in five ledger transactions…"
  Unmarked at this instance; the same figure recurs at :416 inside
  a scenario whose paragraph-end mark covers the scenario.

**What a hostile reviewer says:** "31,247 is not an illustration's
number; it's a measurement's number. Whose? There is no fixture,
no citation, and at :229 not even the illustrative mark."

**Smallest honest fix:** mark it illustrative at :229, or round it
to an obviously illustrative figure.

## RT-09 — The repo's own example cannot exercise six of the sixteen §9.4 rows

**Severity: Medium**

- `example/README.md:64` — "What this example is NOT": not
  production cryptography (HMAC for Ed25519), not a network
  service, not WORM-backed, the anchor "printed, not submitted".
- Against §9.4 rows 4 (HTTP 405 — no HTTP layer), 5 (WORM
  enforcement — a JSONL file), 9 and 12 (ledger query — no
  ledger), 14 (role separation — one process), 15 (HSM — a local
  HMAC key).
- `CONFORMANCE.md` ("Evidence of Conformance"): "Demonstration
  outweighs documentation."

**What a hostile reviewer says:** "By your own standard —
demonstration outweighs documentation — your repository
demonstrated none of the checklist until a red-team branch wrote
the suite, and six rows remain undemonstrable at the grade your
only runnable artifact implements."

**Smallest honest fix:** this branch's `conformance/` suite is
the partial fix: all 16 rows are now executable, with the six
substituted/not-exercisable rows labelled as such in
`conformance/README.md`. The remaining fix is a production-grade
reference deployment the full checklist can run against.

## RT-10 — The illustrative marker itself is malformed in the canon text

**Severity: Low**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:213`, `:229`, `:446` (and
  elsewhere) — figures close with `*(illustrative)**` : an
  opening `*(` against a closing `)**`, which renders as a broken
  italic/bold mix in Markdown and makes it genuinely ambiguous
  which figures a given mark covers (see RT-07 at :229, where the
  ambiguity has a consequence).

**What a hostile reviewer says:** "Even your disclaimers don't
render. If the mark can't be parsed, neither can its scope."

**Smallest honest fix:** normalise the marker to a single form
(`*(illustrative)*`) in the next canon version.

## RT-11 — The front door claims what §9.3 forbids conforming deployments to claim

**Severity: Low**

- `README.md:15` — "CVS creates independent cryptographic evidence
  of what actually occurred during execution."
- Against `BUILDER/CVS_ARCHITECTURE_v3_4.md` §9.3 — a deployment
  claiming "that it guarantees truth" is "not accurately described
  as a CVS-conforming implementation"; the architecture records
  evidence of what was **observed**.

**What a hostile reviewer says:** "'What actually occurred' is a
truth claim. Your own §9.3 disqualifies it. The witness saw events
through a declared surface; it does not know what actually
occurred outside it — your §3.6 says exactly that."

**Smallest honest fix:** README wording aligned to the canon's
own verb: evidence of what was observed at the declared surface.
(README is not canon; this fix needs no version bump.)

## RT-12 — The conclusion's regulatory sentence drops §6's caveats

**Severity: Low**

- `BUILDER/CVS_ARCHITECTURE_v3_4.md:622` — "The EU AI Act, DORA,
  NIS2, GDPR, SEC Rule 17a-4, OSFI, and APRA all require — in
  different forms and at different levels of specificity — audit
  trail integrity resistant to after-the-fact modification.
  Internal logs do not satisfy this requirement. CVS does."
- Against `BUILDER/CVS_ARCHITECTURE_v3_4.md` §6 preamble (:378) —
  the alignment descriptions "are not claims of regulatory
  approval, audit certification, or compliance guarantee", each
  framework's satisfaction "is determined externally".

**What a hostile reviewer says:** "Section 6 is carefully lawyered.
The conclusion then asserts, unqualified, that seven frameworks
'require' what CVS provides and that 'CVS does' satisfy it — the
claim §6 spent a preamble disowning."

**Smallest honest fix:** the conclusion sentence carries §6's
framing ("share structural properties with what each framework
requires") in the next canon version.

## RT-13 — Commercial-layer figures are sourced to vendor marketing, where sourced at all

**Severity: Low**

- `05_COMMERCIAL_LAYER/TAM_EVIDENCE_WITNESS_MARKET.md:99-101` —
  market and audit-fee tables sourced to "Convergent
  auditor/vendor guides (Secureframe, Vanta, Thoropass)" and
  "Sprinto / SecureSlate guides" — vendor marketing pages, cited
  as the basis for market sizing in a document set whose canon
  (§-1) disclaims reliance.

**What a hostile reviewer says:** "Your evidence product's market
case rests on the marketing pages of compliance-automation
vendors — the class of artifact your architecture exists to
distrust."

**Smallest honest fix:** label the commercial-layer tables as
vendor-sourced estimates wherever they appear, or re-source them
to primary publications. Commercial documents are not canon; no
version mechanics are required.

---

## What this report did not find

- No place where the canon claims the reference witness passes
  §9.4 — the gap in RT-01 is an unstated consequence, not a false
  claim.
- No unmarked illustrative figure in `BUILDER/CVS_IMPLEMENTATION_v2_9.md`'s
  §8/§13 tier and cost tables on the lines sampled — the as-built
  pass's illustrative marks are present there (spot-checked, not
  exhaustively audited).
- No schema field, token, or enum in the canon that the example
  witness contradicts: the example's substitutions are declared
  in its own README and on every receipt it emits.

## Method and limits

Findings rest on files read in this repository at `4d197ba6`.
Claims about ESP-CVS and VEX PRIME code rest on the canon's own
status and divergence notes (which cite those repos' paths), not
on reading those repos — they are outside this review's access,
and findings RT-01/RT-03/RT-04 inherit that limit: if the canon's
notes are stale, the findings' severity, not their existence, is
what changes.
