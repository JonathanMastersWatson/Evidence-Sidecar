# TAM: The Market for Independent Evidence & Witness Services

## Status

Informational market-sizing report. It is a resource for a person
or organisation considering building a business around CVS, and a
companion to:

- `BUILD_A_BUSINESS_AROUND_CVS.md` — how to build the business;
- `RECEIPTS_FOR_MACHINES.md` — the evidence case that the
  progression is underway and the demand is real.

It defines no rules and changes no part of the canonical CVS
specification. Every input is sourced; every assumption is printed
on its face; every gap is stated. Where a number could not be
sourced, this report says so instead of estimating silently.

Compiled 8 November 2026. All sources read 2026-11-08.

---

## What Is Being Sized

The market for **independent evidence and witness services**:
businesses that operate tamper-evident, independently verifiable
receipt and record-keeping platforms for machine and AI activity —
automatic event logging, retention, and third-party verification —
sold to regulated organisations as:

1. a **subscription** for the wrapper platform (accounts,
   dashboards, declared endpoints, reporting, review tooling), and
2. a **purse**: prepaid per-receipt charges for witnessing and
   anchoring.

This is the wrapper revenue described in the companion guide. It
is not the market for "AI", for GRC software as a whole, or for
insurance. Those larger markets appear here only as cross-checks.

---

## Method

Two builds, required to reconcile:

1. **Bottom-up (primary).** Count the organisations that must
   produce auditable machine/AI records; multiply by an annual
   revenue per organisation under stated pricing scenarios.
2. **Top-down (check).** The result must sit plausibly inside the
   adjacent markets analysts already measure. If the bottom-up
   figure exceeded the entire AI-governance platform market, the
   model would be wrong, not the market.

TAM is annual revenue at full penetration of the stated
population. SAM narrows to the population a new operator can
actually serve first. SOM is shown as penetration scenarios, not
as a forecast — no source measures adoption of a named witness
product, so no honest forecast exists yet.

---

## Inputs: The Entity Base

| Population | Count | Source |
|---|---|---|
| Financial entities in scope of DORA (EU) | **~22,000** | Regulation (EU) 2022/2554, recital citing the ESRB 2020 report: "approximately 22 000 Union financial entities" across the Art. 2 entity types. The Commission's 2020 proposal said "more than 20,000"; the ~22,000 recital figure supersedes it. |
| Solo insurance undertakings (EU) | **2,319** (2024) | EIOPA, *Generative AI Market Survey*, 1 Feb 2025 — Solvency II database, solo legal entities. (Most are also inside the DORA population; do not add the two counts.) |
| SSM supervised entities (EU banks) | **2,648** (2025); 109 significant institutions | ECB Banking Supervision. (A subset of the DORA population.) |
| ISO/IEC 27001 certificates in force, worldwide | **125,622** certificates / 226,262 sites (31 Dec 2025) | ISO Survey 2025 (+29.9% vs 96,709 in 2024; note the 2024 methodology change to IAF CertSearch makes earlier years non-comparable). |
| SEC reporting issuers (US) | **7,902** (2024) | SEC statistics. Context anchor only. |
| SEC-registered investment advisers (US) | **16,413** (2025) | SEC, *Investment Adviser Statistics*, Dec 2025. Context anchor only. |
| HIPAA covered entities / business associates (US) | **~700,000 / ~1,000,000** | HHS estimate, Federal Register, 17 Mar 2016. A decade old, estimate-only, no registry exists — order of magnitude only; not used in the model. |

**The EU AI Act has no denominator.** No official or reputable
absolute count of high-risk AI systems, providers, or deployers
exists. The only official figure is a share: the Commission's 2021
Impact Assessment expected **5–15% of AI systems** to be high-risk
(CEPS clarification, 24 Sep 2021). Empirical work suggests the
boundary is unsettled (appliedAI, 106 enterprise systems: 18%
clearly high-risk, 40% unclassifiable). This report therefore does
**not** build TAM on an AI Act system count. The AI Act enters as
a demand driver and a SAM expansion dated to its application
(Annex III duties as amended — re-check the consolidated text
before relying on a date), not as a multiplier.

**De-duplication warning.** The public counts are legal entities,
not buying centres. Groups with many licensed subsidiaries are
counted many times. No public source de-duplicates them; the SAM
below carries this as a stated limitation.

---

## Inputs: What Organisations Already Pay for Assurance

These anchors bracket the pricing scenarios. They are what the
same buyers already pay for adjacent, weaker evidence.

| Anchor | Price | Source |
|---|---|---|
| SOC 2 audit fee | Type I ~$7,500–25,000; Type II ~$15,000–50,000+ | Vendor-sourced estimate: convergent auditor/vendor guides (Secureframe, Vanta, Thoropass), 2025–26. All-in first year: ~$20,000 lean to $80,000–350,000. |
| ISO/IEC 27001 certification | First year $14,000–100,000 total; small companies $14,000–28,000; audit alone $7,500–40,000+ | Vendor-sourced estimate: Sprinto / SecureSlate guides, 2026. |
| Compliance-automation platforms | $14,000–32,500 per year (list, small organisations) | Vendor-sourced estimate: Vanta and Drata AWS Marketplace listings, 2026. |
| AI-governance platform (public-sector price list) | $153,750/yr (0–100 AI use cases); $307,500 (101–500); $512,500 (501–1,000) | Vendor-sourced estimate: Credo AI pricing in a public TXShare RFP response, 2026. Reported typical range elsewhere: $30,000–150,000/yr. |
| AI Act compliance cost ceiling | €193,000–330,000 QMS set-up + €71,400/yr, per high-risk product family (provider with no existing QMS) | CEPS study for the Commission Impact Assessment, 2021. A willingness-to-pay ceiling anchor, not a price. |
| Trusted timestamp, retail | **$0.40 per timestamp** | DigiStamp e-TimeStamp (RFC 3161). |
| Trusted timestamp, at volume | **~$0.0095 per record** (~$19,000/yr for 2m records/yr) | DigiStamp enterprise evidence-preservation pricing. |
| Pure anchoring, floor | **$0** to the submitter | OpenTimestamps (Merkle-batched Bitcoin anchoring). Pure anchoring commoditises to zero; the chargeable value is retention, verification, standing, and support. |
| Human witnessing, ceiling | **$25** first notary seal | Proof (remote online notarisation), Help Center, Sep 2026. |

**Pricing-design lesson, sourced:** anchoring sells at
$0–0.01 per record, audited timestamp evidence at $0.40, human
legal witnessing at $25. A per-receipt price is defensible only
when it is clear which of those three the receipt actually is. A
CVS receipt — independently witnessed, chained, retained, and
verifiable without the operator's cooperation — sits between the
timestamp and the notary, and its volume price should be modelled
near the timestamp's volume price, not its retail price.

---

## The Model: Pricing Scenarios (Assumptions, Printed)

Annual revenue per customer organisation, under three scenarios.
The subscription anchor is the guide's own example tier ($50/month
= $600/year). The per-receipt price is modelled at **$0.01**,
bracketed by the DigiStamp volume price (~$0.0095/record, sourced)
below the $0.40 retail timestamp price.

| Scenario | Composition | Revenue / org / year |
|---|---|---|
| **Low** | Subscription only | **$600** |
| **Mid** | Subscription $600 + purse: 100,000 receipts × $0.01 | **$1,600** |
| **High** | Blended enterprise account: tiers + 1,000,000 receipts × $0.01 + review/retention services | **$12,000** |

The receipt volumes (100,000 and 1,000,000 per organisation per
year) are **assumptions**. No public source measures how many
machine/AI events per regulated organisation per year should be
independently witnessed — this is the single largest unanchored
input in the model (see Gaps). The scenarios are built so a reader
can substitute their own volume and re-derive every figure below
with one multiplication.

---

## TAM (Bottom-Up)

Two populations, shown separately because they overlap and must
not be summed.

### Population 1 — EU regulated finance (DORA): 22,000 entities

| Scenario | TAM (annual) |
|---|---|
| Low ($600) | **$13.2m** |
| Mid ($1,600) | **$35.2m** |
| High ($12,000) | **$264m** |

### Population 2 — Global assurance buyers (ISO/IEC 27001 certified): 125,622 organisations

The best available proxy for "organisations that already pay for
independent assurance of their records and controls", worldwide.

| Scenario | TAM (annual) |
|---|---|
| Low ($600) | **$75m** |
| Mid ($1,600) | **$201m** |
| High ($12,000) | **$1.51bn** |

**TAM statement.** The total addressable market for independent
evidence and witness services is **on the order of $0.2–1.5bn per
year** on the global assurance-buyer population at mid-to-high
scenarios, with a hard core of **$35–264m per year** in EU
regulated finance alone. The low scenarios ($13–75m) are what the
market is worth if witnessing never becomes more than a
subscription line item; the spread between low and high is, almost
entirely, the per-receipt purse.

---

## Top-Down Cross-Check

| Adjacent market | Size | Source |
|---|---|---|
| AI governance platforms | **$492m spending (2026), >$1bn by 2030** | Gartner, press release 17 Feb 2026 (narrowest definition: purpose-built platforms only). Other firms: $308m (2025) → $3.59bn (2033), Grand View; $0.62bn (2025) → $2.38bn (2031), Mordor. |
| AI TRiSM (broader: governance + security/runtime) | ~$2.2–3.1bn (2025/26) | Grand View; MarketsandMarkets. Using TRiSM numbers for an evidence product overstates by ~5–10x. |
| GRC platforms | **$51.43bn (2025) → $92.68bn (2031)** | Mordor Intelligence. Grand View's enterprise-GRC cut: $62.92bn (2024). Note Mordor's own narrower eGRC report says $21.04bn (2025) — same firm, 2.4x apart. Definitions, not growth rates, are the risk. |
| RegTech | ~$18–22bn current; credible 2030 range $38–71bn | The Business Research Company; Grand View; TechSci. (One firm's $711bn-by-2030 figure is an outlier and is not used.) |
| Timestamping services | $337m–$1,023m (2025) | Low-tier firms only (Bosson; PW Consulting; WiseGuy) — directional only, definitions incompatible. |
| "Compliance evidence" / "independent witness" services | **No published market size exists** | No analyst firm found publishes this category. Its absence is a finding, not an oversight in this report. |

**Reconciliation.** The bottom-up TAM ($0.2–1.5bn) sits inside
the AI-governance platform market's own trajectory ($0.5bn in
2026, >$1bn by 2030 on Gartner's narrow definition) and is a thin
slice — roughly 0.4–3% — of the GRC platform market. That is the
expected shape for a single evidence layer inside a large
governance stack, and it means the bottom-up model is not
inflated relative to what analysts already measure. It also means
the honest claim is a **wedge market with a large ceiling**, not a
giant market today.

---

## SAM: The Beachhead

The serviceable available market for a new independent operator is
**Population 1: EU regulated finance under DORA — 22,000 entities,
$35.2m per year at the Mid scenario** ($13.2m Low / $264m High).

Why this beachhead:

- The duty already applies (DORA has applied since 17 January
  2025): registers, incident records, and ICT-risk evidence are
  present-tense obligations, not future ones.
- The buyers already pay for assurance (SOC 2, ISO 27001,
  supervisory examinations) at prices far above the Mid scenario.
- Insurers inside this population are the demand signal's centre:
  65% of surveyed EU insurers are already actively using GenAI
  (EIOPA, 347 undertakings, 2025).

Stated limitations: 22,000 entities are fewer buying centres
(groups de-duplicate downward, by an amount no source publishes);
AI Act deployer duties expand this SAM from their application
dates; UK and US finance are adjacent expansions this report does
not size, because their entity anchors are weaker (the HIPAA
counts are a decade-old estimate; SEC populations are solid but
their record-keeping duties map differently).

---

## SOM: Penetration Scenarios (Not a Forecast)

Share of the SAM population, at the Mid revenue scenario
($1,600 per organisation per year):

| Penetration of 22,000 entities | Customers | Annual revenue |
|---|---|---|
| 0.1% | 22 | ~$35,000 |
| 1% | 220 | ~$352,000 |
| 5% | 1,100 | ~$1.76m |

At the High scenario ($12,000), the same penetrations are
~$264,000 / ~$2.64m / ~$13.2m. A single enterprise account at the
Credo-AI price-list level ($153,750–512,500/yr; vendor-sourced estimate) is worth roughly
100–320 Mid-scenario customers — the early market is likely to be
a small number of large, regulated accounts plus a long tail, not
the tail alone.

These are scenarios a builder can plan against. They are not
predictions: no source measures adoption of, or willingness to pay
for, a named independent witness product (see Gaps).

---

## Demand Signals

1. **Insurance demand for AI cover is measured, and it prices
   governance.** Geneva Association, *Gen AI Risks for Businesses*
   (Oct 2025), survey of 600 corporate insurance decision-makers in
   China, France, Germany, Japan, the UK and the US: "Over 90% of
   businesses show interest in insurance cover for Gen AI risks;
   two thirds would pay at least 10% higher premiums for such
   coverage" (press release, 2 Oct 2025). The report summary's
   stronger wording: more than 90% "believe they need insurance to
   protect against AI-related risks", and insurers "are tightening
   underwriting standards by scrutinising insureds' AI systems and
   governance practices (akin to a technical audit) before granting
   coverage." 71% had already implemented GenAI in at least one
   function. — This measures demand for *coverage and scrutable
   governance*, not for a named witness product; the step to
   "underwriters will reward auditable evidence" is an inference
   and is labelled as one.
2. **AI insurance is a real, fast-growing premium pool.**
   Deloitte Center for Financial Services (4 Aug 2025): AI-specific
   insurance premiums reach **~$4.8bn by 2032 at ~80% CAGR** (from
   an implied ~$40m in 2024) — still only ~0.34% of commercial P&C
   premiums. Commercial AI-liability estimates disagree 12x on the
   base year and are not used.
3. **Governance work is already mainstream.** IAPP, *AI
   Governance Profession Report 2025*: 77% of surveyed
   organisations are working on AI governance (~90% of those
   already using AI); only 1.5% said they would need no additional
   AI-governance staff in the next year. Adoption is measured;
   budget growth is not (see Gaps).

---

## Gaps: What This Model Could Not Source

Stated plainly, because a TAM that hides its gaps is marketing:

1. **Per-organisation event volumes.** How many machine/AI events
   per regulated organisation per year should be independently
   witnessed is unmeasured anywhere. It is the purse multiplier —
   the difference between the Low and High scenarios — and it is
   currently an assumption, not a datum.
2. **Willingness to pay for verification itself.** Geneva measures
   willingness to pay for *insurance*; nothing found measures
   willingness to pay for independent evidence as such.
3. **No AI Act denominator.** No absolute count of high-risk
   systems, providers, or deployers exists; only the 2021 share
   estimate (5–15%).
4. **No SOC 2 volume.** SOC 2 reports are private, unregistered,
   and uncounted by the AICPA. The largest assurance market in the
   US has no public denominator.
5. **No category market size.** No analyst publishes a size for
   "compliance evidence" or "independent witness" services; the
   B-adjacencies (timestamping, audit software) use incompatible
   low-quality definitions and would double-count if summed.
6. **No group de-duplication.** Entity counts are legal entities;
   buying-centre counts do not exist publicly.
7. **No DORA ICT-provider total.** Registers of Information are
   filed with supervisors, not published; only the 19 designated
   Critical ICT Third-Party Providers (ESAs, 18 Nov 2025) are
   public.
8. **No AI-governance budget-growth rate.** Surveys measure
   adoption and staffing, not budget growth.
9. **Stale US healthcare counts.** The HIPAA population figures
   are HHS estimates from 2016.

A builder using this report should treat the gaps as the research
agenda: the first operator to measure gap 1 and gap 2 in a real
deployment owns the numbers everyone else is currently assuming.

---

## How to Use This Report

1. Pick your population (start with SAM, Population 1).
2. Pick your scenario — and say which one, out loud, wherever you
   quote a figure from this report.
3. Substitute your own measured receipt volumes and prices as
   soon as you have them; every table here re-derives with one
   multiplication.
4. Update the entity base when regulators publish new counts
   (EIOPA and the ECB update theirs; the ISO Survey is annual).

---

## Sources

Primary and regulator sources:

- Regulation (EU) 2022/2554 (DORA) — https://eur-lex.europa.eu/eli/reg/2022/2554/oj/eng
- European Commission, DORA policy page — https://finance.ec.europa.eu/digital-finance/cyber-resilience_en
- EIOPA, *Generative AI Market Survey* (BoS-25-679), 1 Feb 2025 — https://www.eiopa.europa.eu/document/download/bec886e2-dea0-4bbe-9624-d5f23f85700a_en?filename=EIOPA-BoS-25-679-GenAI-Report.pdf
- EIOPA, Insurance Risk Dashboard, 29 Oct 2026 — https://www.eiopa.europa.eu/eiopa-risk-dashboard-highlights-market-and-cyber-risks-key-concerns-europes-insurers-2026-10-29_en
- ECB Banking Supervision (SSM statistics) — https://www.bankingsupervision.europa.eu/home/html/index.en.html
- CEPS, "Clarifying the costs for the EU's AI Act", 24 Sep 2021 — https://www.ceps.eu/clarifying-the-costs-for-the-eus-ai-act/
- ISO Survey 2025 (dataset summary) — https://www.glocalinsight.com/resources/iso-certification-statistics/ ; https://www.iso.org/the-iso-survey.html
- SEC, *Investment Adviser Statistics*, Dec 2025; SEC reporting-issuer statistics, 2025
- HHS, Federal Register Vol. 81 No. 52, 17 Mar 2016 — https://www.govinfo.gov/content/pkg/FR-2016-03-17/pdf/2016-06016.pdf
- Geneva Association, *Gen AI Risks for Businesses*, Oct 2025 — press release: https://www.genevaassociation.org/press-releases/nine-ten-businesses-show-interest-insurance-cover-gen-ai-risks-new-geneva ; summary: https://www.genevaassociation.org/sites/default/files/2025-10/gen_ai_report_summary_0110_final.pdf
- Deloitte Center for Financial Services, AI insurance market, 4 Aug 2025 — https://www.deloitte.com/us/en/insights/multimedia/videos/ai-insurance-market-potential.html
- DigiStamp, e-TimeStamp pricing — https://www.digistamp.com/subpage/scientists-and-engineers
- Proof, notarisation pricing, Sep 2026 — https://support.proof.com/hc/en-us/articles/22372310048919-How-Much-Does-Notarization-Cost-on-the-Proof-Platform

Analyst and commercial sources (projections; definitions as
stated in the tables):

- Gartner, AI Governance Platforms press release, 17 Feb 2026 (via secondary citation)
- Grand View Research, AI Governance; Enterprise GRC; AI TRiSM; RegTech — https://www.grandviewresearch.com/industry-analysis/ai-governance-market-report
- Mordor Intelligence, GRC Platforms; Enterprise GRC; AI Governance Platforms — https://www.mordorintelligence.com/industry-reports/governance-risk-and-compliance-platforms-market
- MarketsandMarkets, AI TRiSM — https://www.marketsandmarkets.com/Market-Reports/ai-trust-risk-security-management-trism-market-8112669.html
- The Business Research Company, RegTech — https://www.thebusinessresearchcompany.com/report/regtech-global-market-report
- IAPP, *AI Governance Profession Report 2025*
- Credo AI pricing, TXShare RFP 2026-010 response (public-sector price list)

All sources read 2026-11-08.
