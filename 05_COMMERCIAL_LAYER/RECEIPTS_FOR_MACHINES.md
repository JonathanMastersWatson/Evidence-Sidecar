Evidence Paper · Position & Review Research compiled 8 November 2026 · Sources read 2026-11-08

# Receipts for Machines: a progression _already underway_

Independent, tamper-evident evidence infrastructure for machine and AI activity is not a breakthrough waiting to be invented. That is the thesis of Jonathan M. Watson's _Evidence Systems_ (Machine Speed Papers, No. 3) — stated there first, in his own words — and it is independently corroborated by a line that runs from Certificate Transparency through Sigstore to an IETF standard that literally issues receipts: assembled from mature, off-the-shelf parts, and pulled forward by regulation, risk management, and insurance.

> **Status:** Informational evidence paper. It is a resource for a person or organisation
> considering building a business around CVS — the case that the progression is already
> underway, that the system can be built today from off-the-shelf parts, and that the
> demand is real and growing, driven by regulation, risk management, and insurance.
> It is not normative canon: the binding rules of the commercial layer remain in this
> folder's normative documents. The companion how-to guide is
> [BUILD_A_BUSINESS_AROUND_CVS.md](BUILD_A_BUSINESS_AROUND_CVS.md).
>
> **Compiled:** 8 November 2026 · All sources read 2026-11-08.

- **Thesis:** Watson, Paper 3 — _Evidence Systems_ (2026)
- **Claim tested:** three legs — progression · feasibility · demand
- **Corroboration:** 7 independent sources — standards, law, regulators, peer review
- **Verdict:** Paper 3 states it; the outside stack confirms it

## The claim, in three legs

LEG 1 · PAPER 3, CH. 5

### It is already happening

Paper 3 calls it “independent discovery, not invention”: the five witness primitives keep turning up in systems built independently, by people who never read the argument. Corroboration: public, append-only logs have run at internet scale since 2013, and in June 2026 the IETF standardised the general pattern — its Transparency Service issues a _receipt_.

Thesis + strong corroboration

LEG 2 · PAPER 3, CH. 7

### It is built from existing parts

Paper 3: every one of the five primitives maps onto a component that already exists, off the shelf, in wide production use — the work is integration, measured in weeks, not years. Corroboration: hashes, Merkle trees, COSE signatures, append-only logs, OSCAL, CycloneDX, OIDC — no new cryptography anywhere in the stack.

Thesis + strong corroboration

LEG 3 · PAPER 3, CH. 10 & 12

### The demand is real

Paper 3 locates the pressure in whoever checks the most witnesses — the insurer, the CFO, procurement — and sets out what the underwriter actually asks for. Corroboration: the EU AI Act mandates automatic lifetime logging, insurance supervisors map record-keeping onto AI, and over 90% of surveyed businesses want GenAI cover.

Thesis + strong corroboration · one honest gap

### Abstract

The thesis is stated first by the author's own paper: Jonathan M. Watson, _Evidence Systems: Why Independent Witnesses Emerge at Machine Speed_ (The Machine Speed Papers, No. 3, v1.1, July 2026). Paper 3 makes the three-part claim directly — independent, tamper-evident evidence infrastructure (1) is a progression already underway, not a breakthrough technology; (2) can be built today from mature, off-the-shelf components; and (3) faces real, growing demand driven by regulation, enterprise risk management, and insurance underwriting. This page puts Paper 3 in the lead position, then tests it against seven independent sources — IETF standards, a peer-reviewed systems paper, EU primary law, an insurance supervisor's opinion, an insurer think-tank survey, and a 2026 preprint on machine-readable AI compliance evidence — with Paper 6, _Machine-Speed Economics_ , backing it from the economics side. The outside stack corroborates the thesis; it does not replace it. One limit survives the corroboration: the insurance evidence supports demand for auditable governance and coverage, not for any named receipt product. Those limits are stated plainly in §7 rather than smoothed over.

§1

## The thesis: Watson, Paper 3 — _Evidence Systems_

Before the outside evidence, the author's own paper. _Evidence Systems: Why Independent Witnesses Emerge at Machine Speed_ is Paper 3 of the Machine Speed series, and it makes this page's argument more directly than any external source — in the author's own words, leg by leg.

Thesis · The author's own paper

### Evidence Systems: Why Independent Witnesses Emerge at Machine Speed

Jonathan M. Watson · The Machine Speed Papers, No. 3 · Version 1.1 · July 2026 · SSRN Working Paper No. 7207219 · Licence: CC BY 4.0  
Series: [github.com/JonathanMastersWatson/machine-speed-papers](<https://github.com/JonathanMastersWatson/machine-speed-papers>)

#### The argument, in the paper's own terms

  * **Testimony is not evidence.** A record made by an interested party — the system, its operator, the homeowner in Chapter 1's fire — is testimony, however sincere. Evidence requires a witness that is structurally separate: a _captured event_ , a _chain_ , an _external time reference_ , _administrative separation_ , and a _disclosure interface_ (Ch. 4, the minimal witness).
  * **Progression, not invention (Ch. 5).** The section is titled “Independent discovery, not invention”: the five witness primitives keep turning up in systems built independently, by people who never read the argument — Guardtime's hash-aggregation for Estonian e-government, runtime-governance frameworks, an open decision-record standard, and funded agent-authorization platforms among them.
  * **Demand (Ch. 10 & 12).** The pressure to standardise comes from whoever has to check the most witnesses, most often — an insurer pricing a supply chain, a CFO with five hundred suppliers, a procurement team qualifying fifty vendors — and Chapter 12 sets out what the underwriter actually asks for: denial rate, override rate, whether the kernel was even running, drift toward its limits, and whether compiled policy matches intent.
  * **Regulators converge on the same words.** The paper's interlude notes that every major jurisdiction building an AI framework has independently arrived at the same short list — _traceability, auditability, accountability, oversight_ — without specifying how. A witness satisfies those words by construction.

#### Feasibility and the commercial layer

  * **Off the shelf, today (Ch. 7).** “Every one of the five primitives maps onto a component that already exists, off the shelf, in wide production use” — a read-only tap for capture, a standard hash function for the chain, an RFC 3161 timestamp authority or public-ledger anchor for external time, third-party object storage for administrative separation, and a published root with an open verifier for disclosure.
  * **The wrapper model (Ch. 13).** “The market that cannot be owned”: the protocol must remain unowned, because a witness owned by a single party recreates the self-attestation problem at larger scale. The value sits one layer up, in four places — _deployment, dashboards, integration, and node operation_. That is the commercial wrapper around a witness, stated in the paper first.
  * **Backed by Paper 6.** _Machine-Speed Economics_ (No. 6, v0.2, October 2026) makes the same point from the economics side: its first claim is that the machine-speed economy “requires nothing that does not already exist” — every component maps to deployed technology, and “the assembly is connection, not invention.” Its worked deployments include per-flight insurance bought by a delivery drone's operating agent — nine cents, for eleven minutes, with no broker — priced against witnessed evidence.

**How to cite this page —** Paper 3 is the thesis. The sources in §2–§6 — SCITT, Sigstore, Certificate Transparency, the EU AI Act, EIOPA, the Geneva Association, and Cilla Ugarte et al. — are independent corroboration: parties with no stake in the Machine Speed Papers arriving at the same shape. A claim should cite Paper 3 first, then the outsiders as confirmation.

> “Every one of the five primitives maps onto a component that already exists, off the shelf, in wide production use… The work is integration — connecting five known components correctly and resisting the temptation to add a sixth — and it is measured in weeks, not years.” — Watson, _Evidence Systems_ , Ch. 7

What follows tests that thesis against the independent record. Where the outside sources agree, they strengthen it. Where they stop short — and two of them do, in named places — this page says so rather than borrowing authority the sources do not lend.

§2

## The progression: from certificate logs to receipts

Paper 3's Chapter 5 predicts this pattern: independent builders converge on the same witness shape without contact or shared incentive. The standards record below is the independent corroboration. The core mechanism — an append-only log that anyone can audit, issuing signed proof that a statement was recorded — is not new, not experimental, and not specific to AI. It has been running in production on the public web since 2013.

**Certificate Transparency (CT)** is the deployed template. RFC 9162 (December 2021, obsoleting RFC 6962 from 2013) describes publicly logging TLS certificates

> “in a manner that allows anyone to audit certification authority (CA) activity and notice the issuance of suspect certificates as well as to audit the certificate logs themselves.” — RFC 9162, Abstract

The log is a single append-only Merkle tree. A Signed Certificate Timestamp is the log's promise to append an accepted entry — in other words, a receipt, issued by a party other than the one making the claim, checkable by anyone.

**Sigstore** carried the same pattern into software signing. Newman, Meyers & Torres-Arias (ACM CCS 2022, peer-reviewed) describe an open-source system applying the building blocks of web PKI and transparency logs — the design behind Golang's sumdb — to artifact signatures, with ephemeral keys bound to OpenID Connect identities and a transparency log (Rekor) for the signatures themselves. The paper reported Sigstore already “gaining traction” in 2022: a progression marker, not a launch announcement.

**SCITT** is where the generalisation becomes a standard. RFC 9943 (IETF Standards Track, June 2026) states in its own framing that it generalises Certificate Transparency beyond certificates. It defines signed statements and “transparent statements” embedding COSE receipts, and describes registration with a Transparency Service in these exact words:

> “Registering signed statements with a Transparency Service (TS) is akin to a notarization procedure… Once the signed statement is registered, the TS issues a receipt.” — RFC 9943, §1

The ledger, in the RFC's terms, “represents a linear and irrevocable history of statements made.” Replace “statement” with “machine action” or “AI output” and the architecture being described is precisely an independent, tamper-evident receipt service — arrived at by the standards process, from a decade of deployed practice, without anyone needing a breakthrough.

2013

#### Certificate Transparency begins

RFC 6962 introduces public, append-only Merkle-tree logging of TLS certificates — the pattern every later system inherits.

2021

#### CT v2.0 — RFC 9162

The transparency-log design is revised and consolidated after years of production operation at web scale.

2022

#### Sigstore — ACM CCS

Peer-reviewed transplant of transparency logging to software signing: ephemeral OIDC-bound keys, a public log for signatures, already gaining traction on publication.

2026

#### SCITT — RFC 9943 (June)

The IETF publishes the general architecture as a Standards Track RFC: any signed statement, registered with a Transparency Service, returned with a receipt.

2026

#### Machine-readable AI evidence (April)

Cilla Ugarte et al. extend NIST's OSCAL — the format FedRAMP already mandates — to AI compliance evidence, with an open-source Apache 2.0 implementation. Assessed in §4.

Adjacent standardisation points the same way — SLSA / in-toto provenance attestations, C2PA content provenance, and the W3C Verifiable Credentials Data Model 2.0 (a W3C Recommendation, 15 May 2025). They are noted as corroborating direction, not ranked evidence: CT, Sigstore, and SCITT already establish the receipt-and-log pattern with higher authority.

§3

## Off-the-shelf: nothing in the stack is new

Every element of a receipt infrastructure for machine activity already exists as a published standard or an open implementation. The engineering task is assembly, not invention.

SCITT is assembled entirely from existing IETF primitives: COSE_Sign1 signatures (RFC 9052 / STD 96), CBOR encoding (RFC 8949 / STD 94), COSE receipts and Verifiable Data Structure proofs (RFC 9942), and transparency services maintaining those structures. No new cryptography is proposed anywhere in the architecture. The AI-specific layer makes the same point from the other direction: Cilla Ugarte et al. devote a section to the question “Why Not a New Format?” and answer it with reuse — OSCAL already has validation libraries, converters, and institutional adoption through FedRAMP; NIST maintains both the AI Risk Management Framework and OSCAL; and a single OSCAL file can reference controls from the EU AI Act, NIST AI RMF, and ISO/IEC 42001 simultaneously.

Identity & signing

Digital signaturesCOSE_Sign1 · RFC 9052

Federated identityOpenID Connect · ephemeral keys (Sigstore)

Integrity

Cryptographic hashesSHA-256 over data, weights, artefacts

Bills of materialsCycloneDX

The log

Append-only Merkle treeCertificate Transparency · RFC 9162

Verifiable Data StructuresRFC 9942 · inclusion & consistency proofs

Evidence format

OSCALNIST · mandated for FedRAMP · JSON schema v1.2.1

EncodingCBOR · STD 94

Output: a registered statement returned with a receipt A linear, irrevocable history — checkable by any third party, issued by a service independent of the producer (SCITT, RFC 9943).

The honest limit belongs in the same section: feasibility of _evidence generation_ is demonstrated at prototype scale — the corroborating AI paper validates on two scenarios, tabular credit data and volumetric medical imaging. Neither it nor SCITT demonstrates a deployed, multi-party AI-activity receipt service at Certificate Transparency scale. Paper 3's own feasibility claim is the same one, stated as integration: the supported claim is “can be built today from mature components.” The claim “has been built and adopted at scale for AI activity” is not supported, and this paper does not make it.

§4

## Corroboration, assessed: the compliance-evidence paper

The closest _external_ AI-specific bridge between regulatory demand and buildable evidence infrastructure is a 2026 preprint that starts from an uncomfortable observation: the rules already say what must be assured — they just provide no executable way to produce the evidence. It corroborates Paper 3's feasibility and regulatory-demand legs; it is not the thesis, and it is assessed here on its own terms, limits included.

Corroborating source · Rank 3 of 9

### Making AI Compliance Evidence Machine-Readable

Rodrigo Cilla Ugarte (Venturalítica S.L.) · Miguel Ángel Patricio Guisado, Antonio Berlanga de Jesús & José Manuel Molina López (Applied Artificial Intelligence Group, Universidad Carlos III de Madrid)  
arXiv:2604.13767 [cs.CY] · 15 April 2026 · **Preprint** — submitted to _IEEE Computer_ , Special Issue on AI Governance and Compliance; not peer-reviewed or accepted as presented.  
DOI: [10.48550/arXiv.2604.13767](<https://doi.org/10.48550/arXiv.2604.13767>) · [arXiv abstract](<https://arxiv.org/abs/2604.13767>) · [Full PDF](<https://arxiv.org/pdf/2604.13767>) · Implementation: [Venturalítica SDK (Apache 2.0)](<https://github.com/Venturalitica/venturalitica-sdk>)

#### What it establishes

  * **The regulatory gap is real.** “AI Assurance… has mature policy scaffolding but lacks the infrastructure to operationalize it” — the EU AI Act, ISO/IEC 42001, and NIST AI RMF “specify _what_ to assure but provide no executable format for _how_.”
  * **The fix is reuse.** OSCAL — NIST's standard already adopted for FedRAMP — extended with 16 property extensions, in a three-layer Compliance-as-Code architecture (Policy, Evidence, Enforcement) that generates assurance evidence as a byproduct of model training.
  * **It runs.** Seven evidence probes (code/AST trace, SHA-256 hashes of data splits and model weights, CycloneDX BOM, environment fingerprint, hardware telemetry, carbon, enforcement verification), a registry of 104 metric functions, output validated against the official NIST OSCAL JSON schema — tested on two Annex III high-risk systems: credit scoring and medical-imaging segmentation.
  * **It is open.** Architecture and reference implementation released under Apache 2.0.

#### What it does not establish

  * **Not the progression leg.** Its precedent is cybersecurity compliance (FedRAMP/OSCAL). It does not discuss Certificate Transparency, Sigstore, transparency logs, or deployed tamper-evident AI audit trails. Leg 1 rests on SCITT, Sigstore, and RFC 9162.
  * **Not independent witnessing.** Its evidence is producer-generated and locally stored — persisted to a local vault as an OSCAL Assessment Results document, with SHA-256 hashes computed by probes inside the producer's own pipeline. No external transparency log, no third-party signature, no trusted timestamping, no independent witness. It proves _machine-readable, reproducible_ evidence — not _independently receipted_ evidence. Conflating the two is the main misuse risk of this source.
  * **Nothing on insurance.** A full-text read found no discussion of insurers, underwriters, premiums, or insurability. Its evidence consumers are regulators, auditors, and notified bodies. The insurance leg is carried by EIOPA and the Geneva Association (§5).

**Declared interest —** the paper declares that its first author is founder of Venturalítica S.L., the company that develops and maintains the SDK described. The manuscript received no external funding. **Authors' own limits —** the architecture covers AI Act Arts. 9–15 but not organisational Arts. 16–17; post-market monitoring (Art. 72) and serious-incident reporting (Art. 73) are out of scope; validation is limited to tabular and volumetric-imaging systems; and regulator recognition of the format remains, in the authors' framing, “a policy step beyond the technical contribution of this work.”

Read as corroboration of Paper 3, the picture completes: Cilla Ugarte et al. show the AI-compliance evidence layer can be generated today from an existing standard — Paper 3's off-the-shelf leg, confirmed from the compliance side — and SCITT shows the independent receipt layer it would plug into has just been standardised. Neither external paper makes the other's claim, and neither is cited here as if it made Paper 3's.

§5

## Where the demand comes from: law first, insurance second

Paper 3 locates demand in the parties who must check the record — the underwriter with five numbers to price, the CFO and procurement team drowning in fragmented counterparty claims, and regulators in every jurisdiction converging on traceability, auditability, accountability, and oversight. The sources below corroborate that location independently: part of the demand is already statute; part is a supervisor's published interpretation; and part is measured, in a 600-firm survey, in willingness to pay.

### Regulation: the log is not optional

The EU AI Act (Regulation (EU) 2024/1689) states, in Article 12(1):

> “High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system.” — EU AI Act, Art. 12(1)

Article 12(2) ties that logging to traceability, post-market monitoring, and risk identification. Articles 19(1) and 26(6) require providers and deployers to keep the logs for a period appropriate to the purpose — **at least six months** , unless other law requires longer. And the Act does not arrive alone: Cilla Ugarte et al. document the stacking effect — a European bank deploying credit scoring must simultaneously satisfy AI Act Arts. 9–15, DORA, NIS2, and GDPR Art. 22, plus ISO/IEC 42001 and the NIST AI RMF for other markets. A single incident can trigger four reporting regimes with different authorities, forms, and deadlines. Evidence that is generated once, in machine-readable form, and can be re-checked by any of those audiences is the rational response to that stack.

#### Date caution — read before citing

Cilla Ugarte et al. state the Act's obligations are “binding from August 2026.” That is superseded. Regulation (EU) 2026/1744 (the Digital Omnibus on AI, in force 27 July 2026) moved application to **2 December 2027** for Annex III high-risk systems and **2 August 2028** for Annex I systems. The consolidated EUR-Lex text should be re-checked before any date from this paper is used in a filing or external document.

### Insurance supervision: record-keeping is already an expectation

EIOPA — the European insurance supervisor — published its _Opinion on Artificial Intelligence governance and risk management_ (EIOPA-BoS-25-360, 6 August 2025), addressed to national supervisors. It clarifies how existing insurance legislation (Solvency II, the Insurance Distribution Directive, DORA) applies to AI across pricing, underwriting, claims, and fraud detection. Among its governance areas — alongside fairness, data governance, transparency, human oversight, and accuracy/robustness — sits **documentation and record-keeping** , applied throughout the system lifecycle, including for third-party systems, with ultimate responsibility remaining with the insurer. The honest limit: EIOPA states the Opinion sets no new requirements. It is supervisory interpretation — which is precisely why it matters commercially: it tells insurers what their supervisors already expect to be able to see.

### Insurance market: measured demand, and the underwriting mechanism

The Geneva Association's _Gen AI Risks for Businesses_ (October 2025) surveyed 600 corporate insurance decision-makers across the six largest insurance markets (US, China, UK, Japan, France, Germany):

>90%

of surveyed businesses believe they need insurance to protect against AI-related risks

__

Geneva Association, Oct 2025

⅔

would pay at least 10% more in premiums for such coverage

__

Geneva Association, Oct 2025

71%

had already implemented GenAI in at least one business function — the exposure is deployed, not hypothetical

__

Geneva Association, Oct 2025

The same report names the mechanism that connects insurance to evidence. Insurability is challenged above all by **information asymmetry** — and insurers are responding with “tightening underwriting standards by scrutinising insureds' AI systems and governance practices (akin to a technical audit) before granting coverage.” The report recommends insurers collaborate on governance standards and industry-wide incident data, and require safeguards such as human oversight and bias checks.

Read the three demand sources together and the chain is short: the law requires the logs to exist; the supervisor expects the records to be producible; the underwriter, facing information asymmetry, will scrutinise governance before granting cover — and will price what it cannot scrutinise accordingly. Evidence that a third party can verify without trusting the producer is the asset each of those audiences is, in its own language, asking for.

**Scope note, kept explicit:** the Geneva Association figures measure demand for GenAI _coverage_ and for _scrutinisable governance_ — not demand for a named receipt or witness product. “Underwriters will reward or require auditable evidence” is an inference from the underwriting mechanism the report describes, and it is labelled as an inference wherever this paper relies on it.

§6

## The ranked source stack

Nine sources carry the argument, in two tiers. Tier one is the thesis itself: Watson's Paper 3, ranked first because it states all three legs directly, with Paper 6 backing it from the economics side. Tier two is independent corroboration: Cilla Ugarte et al. as the closest AI-specific external bridge, and SCITT as the strongest single external source for the independent-receipt property itself. The tiers are cited together throughout; no corroborating source is cited as if it were the thesis, and the thesis is not cited as its own corroboration.

Rank| Source| Progression| Feasibility| Demand  
---|---|---|---|---  
1 · Thesis | Evidence Systems: Why Independent Witnesses Emerge at Machine SpeedWatson, J.M. · Machine Speed Papers No. 3 · v1.1 · July 2026 · SSRN 7207219 | Strong — Ch. 5: independent discovery, not invention | Strong — Ch. 7: every primitive off the shelf; integration in weeks | Strong — Ch. 10 & 12: whoever checks the most witnesses; what the underwriter asks for; regulators converge on traceability/auditability  
2 · Thesis support | Machine-Speed Economics: How Evidence Becomes the Price SignalWatson, J.M. · Machine Speed Papers No. 6 · v0.2 · Oct 2026 | Moderate — assembles Papers 1–5 into a working economy | Strong — “requires nothing that does not already exist” | Strong — economics side: price signal, settlement, and the insurance deployment (per-flight cover)  
3 | Making AI Compliance Evidence Machine-ReadableCilla Ugarte et al. · arXiv:2604.13767 · 15 Apr 2026 · preprint | Partial — FedRAMP/OSCAL precedent, cybersecurity only | Strong | Strong regulation/governance · absent for insurance  
4 | An Architecture for Trustworthy and Transparent Digital Supply Chains (SCITT)Birkholz et al. · RFC 9943 · IETF Standards Track · June 2026 | Strong | Strong | Weak–moderate — auditing procedures and regulatory requirements generally  
5 | Sigstore: Software Signing for EverybodyNewman, Meyers & Torres-Arias · ACM CCS 2022 · peer-reviewed | Strong | Strong | Moderate — supply-chain security pressure, not AI regulation or insurance  
6 | Certificate Transparency Version 2.0Laurie, Messeri & Stradling · RFC 9162 · IETF · Dec 2021 | Strong | Strong | Weak — CA accountability, not AI or enterprise demand  
7 | Regulation (EU) 2024/1689 — the EU AI ActEuropean Parliament & Council · 13 June 2024 · Arts. 12, 19, 26 | — | — | Strongest regulatory — logging + retention in primary law  
8 | Opinion on Artificial Intelligence governance and risk managementEIOPA · EIOPA-BoS-25-360 · 6 Aug 2025 | — | — | Strong — insurance supervision: documentation & record-keeping  
9 | Gen AI Risks for Businesses: Exploring the role for insuranceGeneva Association · Oct 2025 · survey of 600 decision-makers | Moderate — insurers already piloting AI products and underwriting changes | — | Strongest quantified — >90% want cover; ⅔ would pay ≥10% more  
  
§7

## What the evidence does not show

A claim is only as good as its stated limits. Four gaps remain open, and any use of this paper should carry them.

#### No single _external_ source covers all three legs

Paper 3 states all three legs — that is what makes it the thesis. But as corroboration, the external claim needs, at minimum, Cilla Ugarte et al. (AI regulatory demand + buildability), SCITT or Sigstore/CT (independent-receipt progression + feasibility), and EIOPA / the Geneva Association (insurance). Anyone citing one _outside_ source for the whole argument — or citing Paper 3 as its own corroboration — is overstating it.

#### Demand is measured for the category, not for a product

Every demand source found speaks to logging, record-keeping, governance, auditability, and insurance coverage in general. No authoritative source found measures demand for, or adoption of, a named independent receipt/witness product for AI activity. A product-level demand claim would need separate primary evidence — procurement records, underwriter requirements naming such evidence, loss-history data.

#### The scale gap is real

No source found shows a transparency-log receipt system operating for _AI activity_ at Certificate Transparency scale. SCITT profiles for AI audit trails exist only as Internet-Drafts (for example, profiles for algorithmic-trading audit trails) — not as RFCs or deployed services — and were therefore not placed in the ranked stack.

#### AI Act dates are in flux

The application dates used here (2 December 2027, Annex III; 2 August 2028, Annex I) rest on Regulation (EU) 2026/1744 as reported in 2026 secondary sources. Re-check the consolidated EUR-Lex text before using any date in a filing or external document.

**Conclusion.** Paper 3 stated the thesis: a witness is not an invention, it is a discovery — five primitives, off-the-shelf components, demand from whoever must check the record, and a commercial layer that sits above an unowned protocol. The independent record confirms it: the progression is documented in standards that anyone can read, the parts are on the shelf under open licences with reference implementations, and the demand is written into primary law, supervisory opinion, and a priced survey. What remains genuinely unbuilt is the join — an independent receipt service for AI activity, operated at scale. That is an execution gap, not a technology gap, and it is exactly the kind of gap that closes.

§8

## References

  1. Watson, J.M. Evidence Systems: Why Independent Witnesses Emerge at Machine Speed. The Machine Speed Papers, No. 3, Version 1.1, July 2026. SSRN Working Paper No. 7207219 · CC BY 4.0 · [github.com/JonathanMastersWatson/machine-speed-papers](<https://github.com/JonathanMastersWatson/machine-speed-papers>) — **the thesis source for this page**.
  2. Watson, J.M. Machine-Speed Economics: How Evidence Becomes the Price Signal. The Machine Speed Papers, No. 6, Version 0.2, October 2026. CC BY 4.0 · [github.com/JonathanMastersWatson/machine-speed-papers](<https://github.com/JonathanMastersWatson/machine-speed-papers>) — backing from the economics side: nothing required does not already exist; the insurance deployment.
  3. Cilla Ugarte, R., Patricio Guisado, M.Á., Berlanga de Jesús, A. & Molina López, J.M. Making AI Compliance Evidence Machine-Readable. arXiv:2604.13767 [cs.CY], 15 April 2026 (preprint, submitted to _IEEE Computer_). DOI: [10.48550/arXiv.2604.13767](<https://doi.org/10.48550/arXiv.2604.13767>) · [arxiv.org/abs/2604.13767](<https://arxiv.org/abs/2604.13767>) · [PDF](<https://arxiv.org/pdf/2604.13767>) · Implementation: [github.com/Venturalitica/venturalitica-sdk](<https://github.com/Venturalitica/venturalitica-sdk>)
  4. Birkholz, H., Delignat-Lavaud, A., Fournet, C., Deshpande, Y. & Lasker, S. An Architecture for Trustworthy and Transparent Digital Supply Chains (SCITT). RFC 9943, IETF Standards Track, June 2026. DOI: 10.17487/RFC9943 · [rfc-editor.org/info/rfc9943](<https://www.rfc-editor.org/info/rfc9943>) · [datatracker.ietf.org/doc/rfc9943](<https://datatracker.ietf.org/doc/rfc9943/>)
  5. Newman, Z., Meyers, J.S. & Torres-Arias, S. Sigstore: Software Signing for Everybody. Proc. ACM CCS '22, 7–11 Nov 2022, pp. 2353–2367. DOI: [10.1145/3548606.3560596](<https://doi.org/10.1145/3548606.3560596>)
  6. Laurie, B., Messeri, E. & Stradling, R. Certificate Transparency Version 2.0. RFC 9162, IETF (Experimental), December 2021. DOI: 10.17487/RFC9162 · [rfc-editor.org/info/rfc9162](<https://www.rfc-editor.org/info/rfc9162>)
  7. European Parliament & Council. Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). 13 June 2024; OJ L, 12 July 2024; in force 1 August 2024. CELEX 32024R1689 · [data.europa.eu/eli/reg/2024/1689/oj](<http://data.europa.eu/eli/reg/2024/1689/oj>) — application dates as amended by Regulation (EU) 2026/1744.
  8. European Insurance and Occupational Pensions Authority (EIOPA). Opinion on Artificial Intelligence governance and risk management. EIOPA-BoS-25-360, 6 August 2025. [eiopa.europa.eu — Opinion page](<https://www.eiopa.europa.eu/publications/opinion-artificial-intelligence-governance-and-risk-management_en>)
  9. Geneva Association (Jia, R. (Alex), lead author; Eling, M. & Wang, T., contributing). Gen AI Risks for Businesses: Exploring the role for insurance. October 2025. [Full report (PDF)](<https://www.genevaassociation.org/sites/default/files/2025-10/gen_ai_report_0110.pdf>) · [Research summary (PDF)](<https://www.genevaassociation.org/sites/default/files/2025-10/gen_ai_report_summary_0110_final.pdf>) · [Press release, 2 Oct 2025](<https://www.genevaassociation.org/press-releases/nine-ten-businesses-show-interest-insurance-cover-gen-ai-risks-new-geneva>)

All sources read 2026-11-08. Quotations are reproduced exactly as located in the research record or in the canonical Machine Speed Papers text, with section, chapter, or article attribution. Where a source's own claim has been superseded (notably the AI Act application dates in ref. 3), the later position is used and the change is flagged in §5.

**Method note.** The thesis source is the author's own Paper 3 (with Paper 6 in support), quoted from its canonical text. The corroboration was assembled from a ranked research record of primary and near-primary sources: standards-body documents, primary legislation, a regulator's published opinion, a peer-reviewed conference paper, one disclosed-interest preprint, and one insurer think-tank survey. Vendor marketing was excluded from the evidence base. Claims are attributed to the leg of the argument each source actually supports; the gaps in §7 are part of the argument, not fine print.

Evidence paper · Compiled 8 November 2026 · All external links point to the publisher, standards body, or archive of record.
