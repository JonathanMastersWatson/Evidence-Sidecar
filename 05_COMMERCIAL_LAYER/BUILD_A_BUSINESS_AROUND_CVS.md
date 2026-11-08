# Build a Business Around CVS

## Status

Guidance only. This section does not change the canonical CVS
specification, the conformance requirements, or the Apache License,
Version 2.0. If this guidance conflicts with the canonical
specification or the licence, the specification and licence govern.

---

## The Invitation

CVS is open infrastructure on purpose.

The Cryptographic Verification Sidecar is released under the
Apache License, Version 2.0 so that independent people and companies
can operate receipt platforms, build customer-facing services around
them, and earn revenue from the work of running those services well.

The opportunity is not to own CVS.

The opportunity is to operate a trustworthy CVS well.

A CVS deployment becomes commercially useful when a customer can
rely on an operator for some combination of:

- always-available evidence intake;
- disciplined key management;
- durable evidence storage;
- public anchoring;
- receipt retrieval;
- independent verification;
- declared observation surfaces;
- dashboards and reporting;
- long-term retention;
- incident and gap disclosure;
- competent support.

The core is open. The business is the accountable operation around
that core.

For the evidence case behind this invitation — why independent
receipt infrastructure is a progression already underway rather
than an invention, why it can be built today from off-the-shelf
parts, and where the demand is coming from — read the companion
paper in this folder: `RECEIPTS_FOR_MACHINES.md`. For the market
size, with sourced inputs and stated assumptions, read
`TAM_EVIDENCE_WITNESS_MARKET.md`.

---

## The Basic Shape

A commercial CVS business normally has two layers:

### 1. The witness core

The witness core receives evidence, preserves its order, detects
gaps, signs receipts, maintains the evidence chain, and anchors
commitments according to its declared policy.

The witness core does not decide whether the underlying business
action was wise, authorised, correct, or true. It witnesses the
evidence it received.

### 2. The wrapper

The wrapper is the customer-facing business around the witness core.
It may provide:

- customer accounts and organisations;
- onboarding;
- declared endpoints and observation surfaces;
- API credentials and usage controls;
- dashboards;
- billing and subscriptions;
- receipt search and export;
- reporting;
- human review workspaces;
- integrations and connectors;
- retention and archive services;
- support and service-level agreements.

The wrapper is where the operator adds commercial value. It is not
where evidence integrity may be rewritten.

A useful rule is:

> **Sell the service around the receipt. Never sell a different
> version of the receipt.**

---

## What Apache 2.0 Makes Possible

Apache 2.0 permits a builder to use, reproduce, modify, and
distribute CVS material, and to build commercial services and
derivative works, subject to the terms of the licence.

In practical terms, an operator may:

- charge for hosting and operating a CVS service;
- charge for support, warranty, or service-level commitments it
  accepts on its own responsibility;
- build proprietary customer-facing software around the open core;
- create a distinct brand and customer relationship;
- specialise in an industry or class of evidence;
- offer dedicated or private deployments;
- charge for integrations, retention, reporting, and review services.

The operator must preserve the licence and required notices, mark
modified files where required, and respect the licence's limits.
Apache 2.0 does not grant rights to another person's trademarks
merely because the underlying code or specification is open.

This section is not legal advice. An operator should obtain advice
for its own jurisdiction, customer contracts, regulated activities,
and risk profile.

The important commercial point is simpler:

> **No royalty is owed merely for building a legitimate business on
> the open CVS foundation. The operator's revenue belongs to the
> operator; so do the operator's obligations.**

---

## Disjoint Means More Than Separate Software

A receipt platform is not independent merely because it has a
different name, repository, database, or login screen.

Disjointness is organisational, operational, cryptographic, and
commercial.

A genuinely disjoint CVS platform has:

### Separate control

The witness operator is not controlled by the system, marketplace,
agent platform, or publisher whose actions it witnesses.

### Separate infrastructure

The witness runs on infrastructure administered by the witness
operator, with separate administrative access and recovery paths.

### Separate keys

Receipt-signing keys and anchoring credentials belong to the witness
operator. The customer or application operator cannot sign receipts
as the witness.

### Separate evidence custody

The evidence store, backups, retention rules, and export path are
under the witness operator's control.

### Separate customer relationship

The application or customer contracts with the witness operator for
the witnessing service. Pricing, support, incidents, and service
terms are the witness operator's responsibility.

### Separate failure domain

Failure or compromise of the application does not silently become
failure or compromise of the witness. Failure of the witness does not
block the witnessed system from operating; it creates a visible
witnessing gap.

### Public-interface integration only

The application connects through the declared public interface. It
has no private back door into the evidence store, receipt-signing
process, chain, or administrative controls.

### Honest affiliation disclosure

If the same person or group controls both the application and the
witness, the relationship must be described as affiliated.

An affiliated deployment can be valuable as a demonstration,
reference implementation, development environment, or internal
service. It demonstrates the interface and the workflow. It does not,
by itself, demonstrate organisational independence.

> **A demonstration may share an owner. A claim of disjoint
> witnessing may not hide shared control.**

---

## Why Production Systems Need Independent Receipt Platforms

An application that both performs an action and issues the only
receipt for that action is asking counterparties to trust one party
for both the act and the record of the act.

A disjoint CVS changes that bargain.

The application remains responsible for what it did. The independent
witness becomes responsible for the integrity and continuity of the
record it accepted. A verifier can check the record without asking
either party to be trusted for the other's job.

That separation supports:

- disputes between counterparties;
- insurance and underwriting review;
- regulatory and audit inquiries;
- agent-to-agent commerce;
- publisher and marketplace records;
- internal investigations;
- long-lived evidence after a vendor relationship ends.

The commercial goal is therefore not one universal witness controlled
by one company. It is a field of competent, interoperable witness
operators from which customers can choose.

Plural witnesses are a feature of the architecture.

---

## The Multi-Witness Pattern

A customer or application may use more than one independent CVS
operator.

For example:

1. an application submits the same evidence commitment to two
   independent witness operators;
2. each operator returns its own signed receipt;
3. each maintains its own chain and anchoring record;
4. a verifier compares coverage, timing, gaps, and receipt validity;
5. disagreement remains visible rather than being resolved silently
   by either operator.

This pattern costs more than a single witness. It may be appropriate
for high-value transactions, regulated records, or evidence whose
later importance justifies redundancy.

A wrapper should make witness choice visible. It should not quietly
replace an independent witness with an affiliated one.

---

## Business Models

An operator may combine the following models. No single model is
required by CVS.

### Hosted receipt service

Customers create an account, declare observation surfaces, submit
evidence, and retrieve receipts through a managed service.

Possible charges include:

- a recurring platform subscription;
- included receipt or event volume;
- usage above the included volume;
- additional organisations, seats, or workspaces;
- premium support.

The subscription buys operation and service features. It must not
create different grades of evidence integrity.

### Prepaid receipt purse

A customer pre-funds an account that pays witnessing and anchoring
costs as receipts are issued.

The purse makes small, high-volume evidence flows commercially
practical. Its rules should state:

- what a receipt costs;
- when a charge occurs;
- what happens when the balance is exhausted;
- whether unanchored or unwitnessed work remains visibly labelled;
- how unused balances and exports are handled.

An empty purse may stop future paid witnessing. It must not rewrite
or invalidate receipts already issued.

### Dedicated witness deployment

An enterprise, consortium, regulator-facing programme, or industry
group pays for a dedicated witness environment operated under its own
service terms.

Charges may reflect:

- dedicated infrastructure;
- retention period;
- key-management requirements;
- anchor frequency;
- support hours;
- audit and reporting obligations;
- service-level commitments.

Dedicated does not have to mean customer-controlled. If the customer
controls the keys and evidence store, the deployment should not be
marketed as an independent witness for that same customer.

### Vertical evidence platform

An operator specialises in a class of records, such as:

- AI and agent actions;
- financial workflows;
- publishing and licensing;
- supply-chain events;
- media provenance;
- software releases;
- healthcare administration;
- public-sector records.

The CVS core remains generic. The wrapper supplies the vocabulary,
integrations, review workflow, reports, and support that make the
evidence useful in that field.

The vertical operator sells domain competence, not a private version
of evidence integrity.

### Review and assurance services

Human-speed services may be offered around machine-speed receipts,
including:

- reviewer workspaces;
- signed human review statements;
- incident reconstruction;
- auditor and counterparty portals;
- scheduled assurance reports;
- evidence-room preparation;
- expert support during disputes.

The human review must remain distinguishable from the machine
receipt. A reviewer evaluates or explains; the witness records.

### Integration and professional services

An operator or partner may charge for:

- feeder and connector development;
- endpoint declaration and onboarding;
- migration from internal logs;
- customer training;
- evidence-model design;
- verifier integration;
- long-term archive migration.

Professional services should leave the customer with portable
receipts and an export path, not dependence on undocumented internal
formats.

### Long-term retention and archive services

Evidence may need to outlive the application that created it.

An operator may charge for:

- extended retention;
- geographically separated copies;
- periodic integrity re-checking;
- format and media migration;
- successor-operator transfer;
- verified archive export.

Retention pricing must be separated from the right to verify an
already issued receipt.

### White-label wrappers and platform wireframes

A platform builder may accelerate independent operators by supplying
a white-label wrapper and a standard wireframe pack. The operator can
then launch under its own brand without first designing every
customer-facing screen.

The wireframe pack should cover the wrapper's recurring surfaces:

- account and organisation onboarding;
- endpoint and declared-surface setup;
- API credential and connection management;
- receipt search, viewing, and export;
- purse, subscription, and usage views;
- gap and incident notices;
- reviewer workspaces;
- independent-verifier access;
- operator administration, visibly separated from witness custody.

For platform builds accompanying this guidance, a white-label shell
and wireframe pack are part of the wrapper provision.

White-label means the shell may change:

- product name and logo;
- colours and visual identity;
- customer-facing domain;
- language and market-specific workflow;
- the operator's own pricing and contract presentation.

White-label must never hide or replace:

- the legal identity of the witness operator;
- the receipt issuer;
- the receipt-signing key identifier;
- the evidence object's identity or schema;
- the witness's anchoring and gap record;
- the distinction between the application, wrapper, and witness.

Branding is a surface. Provenance is not.

A proprietary wrapper and its wireframes may be licensed on the
builder's own commercial terms. That licence does not convert the
Apache-licensed CVS core into proprietary property, and it must not
give the licensee a private route to alter evidence or receipts.

The witness must also remain independent of the white-label licensee
when independence is claimed. Supplying the wrapper does not make the
supplier the witness, and operating the wrapper does not entitle the
licensee to present an affiliated witness as disjoint.

---

## What the Customer Is Buying

The customer is not buying truth.

A CVS receipt does not prove that an underlying claim was correct,
that a person acted honestly, or that a business decision was sound.
It provides independently checkable evidence about the record the
witness received and preserved.

The customer is buying:

- an accountable witness operator;
- continuity of the evidence chain;
- disciplined signing and anchoring;
- durable custody;
- visible gaps;
- retrieval and export;
- independent verification;
- a service organisation that answers when something goes wrong.

Marketing must preserve that distinction. Overclaiming destroys the
value of the receipt.

---

## Pricing Rules That Protect the Evidence

Pricing is the operator's commercial choice. The following boundaries
protect the credibility of the service:

1. **Do not sell grades of integrity.** A lower-priced receipt must
   not be silently weaker, less ordered, or easier to alter than a
   higher-priced receipt.

2. **Do not charge for suppression.** No customer may pay to remove
   an inconvenient gap, rewrite history, or make a missing receipt
   appear present.

3. **Do not hold issued receipts hostage.** A customer may lose
   wrapper features when a subscription ends, but independent
   verification of already issued receipts must remain possible.

4. **Separate payment failure from evidence truth.** Late payment is
   a commercial event. It is not evidence that earlier receipts are
   false.

5. **Publish the unit being sold.** State whether the price covers an
   event, a receipt, an anchor batch, stored volume, retention time,
   a declared surface, or a service period.

6. **Make anchoring policy explicit.** State what is anchored, how
   often, where, and what delay or failure means.

7. **Charge for work, not obedience.** Support, uptime, retention,
   review, and reporting are legitimate services. Changing the
   evidentiary result is not.

---

## A Practical Build Sequence

### Step 1 — Choose the record and the customer

Name the evidence class, the party who needs it later, and the
dispute or review in which it will matter.

Do not begin with “all logs.” Begin with a record someone will pay to
defend.

### Step 2 — Decide who operates the witness

Identify the legal and operational operator. If the operator is
affiliated with the system being witnessed, say so.

For a production independence claim, use an operator outside the
application operator's control.

### Step 3 — Deploy the witness core

Run the CVS witness under the operator's own infrastructure, keys,
administrative accounts, monitoring, backups, and incident process.

Document any modification to CVS material as required by Apache 2.0.

### Step 4 — Build the wrapper outside the witness boundary

Place accounts, billing, dashboards, reporting, and customer workflow
in the wrapper. Connect the wrapper to the witness through the same
declared interfaces available to other authorised clients.

Do not give the wrapper a private method for changing evidence,
receipts, chain order, or gap status.

### Step 5 — Declare the observation surfaces

For each customer, record:

- which systems or endpoints are observed;
- what evidence is submitted;
- who may submit it;
- expected timing or volume, if relevant;
- the receipt and anchoring policy;
- retention and export terms.

Absence must become visible when a declared surface stops reporting.

### Step 6 — Publish the witness identity

Publish enough information for customers and verifiers to identify:

- the operator;
- the service endpoint;
- supported CVS versions or interfaces;
- receipt-signing key identifiers;
- anchoring policy;
- retention policy;
- incident and gap policy;
- export and exit process.

A customer should know whose receipt it holds.

### Step 7 — Set the commercial terms

State plainly:

- what is included;
- what is charged by use;
- what happens when payment fails;
- what happens when the purse is empty;
- what remains available after cancellation;
- how records are exported;
- how long records are retained;
- what support and service levels apply.

### Step 8 — Prove independent verification

Before selling independence, demonstrate that a third party can:

- receive a receipt;
- obtain the needed evidence commitment;
- verify the signature and chain relationship;
- check the anchor, where one is claimed;
- detect a deliberately altered copy;
- identify a gap without asking the operator to certify it verbally.

### Step 9 — Offer an exit

A trustworthy witness expects to be replaceable.

Customers should be able to export their receipts and evidence
commitments in a documented form, move to another operator, and keep
verifying records issued during the relationship.

Portability is not a threat to the business. It is evidence that the
business is selling service rather than captivity.

---

## Go-Live Disjointness Checklist

Before describing a deployment as a disjoint receipt platform,
answer each question publicly or in the customer contract:

- Who is the witness operator?
- Who controls the witness operator?
- Is that control separate from the application being witnessed?
- Who owns and protects the receipt-signing keys?
- Who administers the evidence store?
- Can the application operator alter, delete, or reorder evidence?
- Can the application operator suppress a gap?
- Does the application use only the public witness interface?
- Who receives the customer's payment for witnessing?
- Who is responsible for witness incidents and disclosures?
- Can an independent verifier check an issued receipt?
- Can the customer export its records and change operators?
- Is any affiliation between the parties disclosed?

If the honest answer reveals shared control, call the deployment
affiliated. Do not call it disjoint.

---

## Anti-Patterns

The following are incompatible with a trustworthy CVS business:

- the application operator secretly operating the “independent”
  witness;
- a shared administrator who can alter both application and evidence
  records;
- paid deletion or suppression of receipts and gaps;
- receipts whose verification requires permission from the party
  being witnessed;
- premium “more true” evidence tiers;
- proprietary receipt formats designed to prevent exit;
- a wrapper with private write access to the witness chain;
- claims that a receipt proves the underlying action was correct;
- an anchoring claim with no published anchoring policy;
- marking an affiliated demonstration as independent production
  evidence.

Each anti-pattern converts a witness into part of the performance it
was supposed to observe.

---

## The Market CVS Is Intended to Create

CVS does not need every application to build its own witness from
scratch. Nor does it need every witness to belong to one platform.

It needs independent operators who can be chosen, compared, replaced,
and—where the evidence justifies the cost—used in combination.

One operator may serve publishers. Another may serve financial
institutions. Another may specialise in AI agents, public records,
software supply chains, or community infrastructure. Each may build a
different wrapper, charge differently, and compete on reliability,
service, retention, reporting, and trust.

That competition is possible because the foundation is open.

> **CVS supplies the common evidence discipline.
> Independent businesses supply the service.
> Customers choose the witness.**

That is the purpose of the Apache release.
