# What the Record Can Prove

Per-action execution evidence and the underwriting of agentic AI. A paper for underwriters and product governance boards.

Dec 4, 2026 · @Jonathan M Watson

## Summary

The loss that agentic AI cover finds hardest to adjust is not a wrong model output. It is an agent action that cannot be reconstructed to claim standard, because the only record of the action was produced by the party whose conduct is in dispute.

The defect is structural: in most systems, recording begins after the decision has been made. This paper describes a two-part mechanism that moves the record to the decision point. An execution boundary returns allow or deny before any state changes. An independent witness, controlled by a different party, records the proposal, the rule applied, the decision and the result.

A record produced this way can establish existence, sequence, integrity and declared scope. It cannot establish correctness, intent or causation, and it cannot show that no action took place outside the declared scope.

The paper sets out how a carrier could write a condition around that record, what a first pilot has to prove, and the gaps that remain in the reference implementation today. Insurability remains a carrier's decision. This paper does not argue that any risk becomes insurable.

**Scope note.** Product and software names appear only in the technical appendix. Statements marked \[GAP\] identify facts this paper could not source. Financial figures are deliberately absent.

## 1. The claim that fails

The scenario in this section is illustrative. The insured, the agent and the figures do not describe a real loss. The structure of the dispute is drawn from the triggers and exposures that current affirmative AI products name, which are cited in section 5.

### 1.1 The insured and the agent

The insured is a mid-sized industrial parts distributor. The distributor runs an accounts payable agent: an AI system that reads supplier invoices, matches them to purchase orders, proposes payments and submits approved payments to the distributor's bank through an API.

The distributor configured the agent with written limits. The agent may pay invoices up to a per-payment ceiling. The agent may pay only suppliers on an approved list. The agent may not change a supplier's bank details. A change of supplier bank details requires a separate verification step outside the agent's authority.

The distributor holds a standalone AI liability policy with a first-party element. The policy responds to an "AI incident", defined in the wording as an event in which an AI system acts outside its authorised scope or fails within its established controls. The policy also carries a condition that the insured maintains the agent controls declared at proposal.

### 1.2 The loss

At 01:52 one night, the bank details held for one approved supplier are changed to an account controlled by a fraudster. At 02:14:03, a change to the agent's rule set is saved. At 02:14:04, the agent begins its overnight payment run. By 02:14:15, eleven seconds later, the agent has paid 214 invoices to the altered account. No person sees any of the 214 payments before it executes. The distributor discovers the loss eleven days later, when the genuine supplier chases payment.

The distributor notifies a claim. The claim asserts that the agent paid to an altered account in breach of its configured limits, and that the breach is an AI incident under the policy.

### 1.3 What the carrier has to decide

The adjuster has to answer five questions before the claim can be settled.

1. Did the agent make the payments, or did a person, a script or another system make some of them? Only payments the agent made fall within the AI incident trigger.
2. Which rules was the agent operating under for each payment? The insured says the bank-detail rule was in force throughout the run. The agent vendor's configuration history shows a rule set saved at 02:14:03, one second before the run began.
3. Were the payments outside the agent's authorised scope, or inside a scope that the insured had widened? If the insured widened the scope, the event may fall outside the trigger, or may breach the controls condition.
4. When did each payment occur relative to the policy's inception and retroactive dates, and relative to the date of notification?
5. Is the loss one AI incident or 214? The answer drives the deductible, the aggregate and any per-incident sub-limit.

### 1.4 What evidence exists

The evidence available to the adjuster comes from four places.

The agent vendor's platform holds an activity log. The vendor operates the platform, writes the log and controls its retention. The vendor is a potential subrogation target if the agent malfunctioned.

The distributor's finance system holds the payment records. The distributor controls the finance system. The distributor is the claimant.

The bank holds transfer records. The bank records show that 214 transfers left the account and where each transfer went. The bank records do not show which system initiated each transfer or which rule set applied.

The distributor's IT team holds a configuration export taken the day after discovery. The export was produced after the loss was discovered.

### 1.5 Where the claim fails

Each of the five questions in 1.3 depends on a record that only an interested party produced.

The question of who made each payment depends on the vendor log and the finance system log. The vendor and the insured both wrote those logs, and both have an interest in the answer.

The question of which rules applied depends on a configuration history held by the vendor and an export taken by the insured after the loss. Neither record was fixed at the time of each payment by a party with no interest in the outcome.

The question of authorised scope depends on the same configuration records. The adjuster cannot tell from those records whether the 02:14:03 edit widened the agent's authority or merely changed a display setting.

The question of timing can be partly answered from bank records. The bank records fix when money moved. The bank records do not fix when the agent decided to move it. With the rule change and the first payment one second apart, the question of which rules applied turns on an ordering that no settlement record shows.

The question of one incident or 214 depends on whether the payments shared a single cause under a single rule set. That question again depends on the configuration history.

The adjuster can still settle the claim. The adjuster will settle it on testimony: statements from the insured, statements from the vendor, and an expert report reconstructing events from logs that the expert has to trust. The settlement will take longer and cost more, and the result will rest on credibility rather than on a record either party can check.

### 1.6 What the scenario shows

The model inside the agent may have performed exactly as designed. The model may have read each invoice correctly. The claim does not fail because the model was wrong. The claim fails because no one can show, from a record that the disputing parties did not control, what the agent proposed, which rule was applied, what was decided and what happened next.

> **An agent action that cannot be reconstructed from a record outside the disputing parties' control is the loss event the rest of this paper addresses.**

## 2. Why the record is the weak link

In most operating systems, the record of an action is written after the decision to take the action. Writing the record after the decision is the structural defect this paper addresses. Faster agents make the recording defect larger. Faster agents did not create the recording defect.

### 2.1 Recording sits after the decision

A typical business system has a decision point and a recording point. At the decision point, something (a rule engine, a model, a person, an agent) decides that an action will happen. At the recording point, the system writes a log entry, a database row or an audit event describing what happened.

In most systems the recording point comes after the decision point. The record therefore describes an outcome. The record rarely describes the proposal that was considered, the rule that was applied to it, or the inputs the rule saw.

An adjuster reading an outcome-only record can see that a payment was made. An adjuster reading an outcome-only record cannot see whether the payment was checked against a limit, which version of the limit applied, or whether the check was skipped.

### 2.2 The defect already exists in human-speed claims handling

The recording defect is not specific to AI agents. A practitioner case from a production health claims environment documented the same ordering problem in a process run by people, as set out in the author's earlier paper \[A9\], *Uninsurable by Design* (March 2026), sections 2 to 6.

In that case, assessors mapped unrecognised treatment codes to the nearest code in the benefit table, and the claim record kept only the proxy code. Assessors lifted benefit limits under delegated authority, and the claim record kept only the approved amount, with the override held in a separate change log. Claims flagged by a model for manual review were resolved by an assessor, and the claim record kept only the approval, with no reasoning attached.

In each of those three examples, the consequential decision was made before the recording point. The record that survived showed a compliant outcome. The record did not show how the outcome was reached.

Agentic systems take the same structure and remove the person. An agent makes the decision, and a log entry describes the result. Agentic systems can make far more decisions per day than a claims team, so the volume of decisions with no decision-time record grows by the same factor.

### 2.3 Three structural attacks on an internal log

An internal log is a log produced by the system under scrutiny, stored on infrastructure that the operator controls, and changeable by administrators with elevated access. The witness architecture specification (\[A1\], section 1.1) identifies three structural attacks that an internal log cannot answer. Each attack is available to any opposing party in a coverage dispute, whatever the log's technical quality.

**Alteration.** The operator could have changed the log after the event. Showing that the operator did not change the log requires showing that change was technically impossible. An internal log cannot show that, because the operator holds the means to change it.

**Selection.** The operator controlled which events were logged. A missing entry in an internal log cannot be distinguished from a deliberate omission, because nothing outside the log fixes what the log should contain.

**Trust boundary.** The log sits inside the operator's own trust boundary. A verifier must trust the operator in order to accept the log. In a dispute, trust in the operator is the thing in question.

None of the three attacks depends on the operator having done anything wrong. Each attack depends only on the operator having been able to. Better logging software does not remove any of the three attacks, because each attack is about who controls the log, not how well the log is written.

### 2.4 Consequences for the five questions in section 1

The five questions in section 1.3 are who acted, under which rules, within which scope, when, and as one event or many.

An outcome-only record written by an interested party can answer "what happened" but not "what was decided, under which rule". For every one of the five questions, the alteration, selection and trust-boundary attacks apply to whatever answer the internal log gives.

A carrier settling on that record is settling on testimony. Testimony has a cost, a timescale and a credibility discount, and none of those can be priced from the record itself.

### 2.5 What a fix has to change

A fix has to change two things. The first change is where the record is made: at the decision point, before state changes, rather than after the outcome. The second change is who makes the record: a party that does not control the system being recorded and cannot be directed by it.

The first change without the second gives a better internal log, still open to all three attacks. The second change without the first gives an independent record of outcomes, still silent on what was decided and why. Section 3 describes a mechanism that makes both changes.

### 2.6 Human speed and machine speed

The recording defect is the same at both speeds. What changes between the two speeds is what an adjuster can fall back on when the record is weak.

|  | Human speed (the status quo) | Machine speed (agentic operations) |
| --- | --- | --- |
| Who decides | A person: an assessor, a supervisor, a clerk | An agent, under rules set in advance |
| Volume | Tens or hundreds of decisions a day per person | Hundreds of decisions in seconds, as in the section 1 scenario |
| Review before the action | Possible: a supervisor can check a decision before it is executed | Not possible: each action executes before any person could see it |
| What a weak record leaves | A person who can be interviewed, give a statement and be cross-examined | No person who made the decision; only the agent's logs and the vendor's logs |
| Where human judgement sits | At the moment of each decision | Upstream, in writing the rules the agent is checked against |

At human speed, a weak record is costly but survivable. An adjuster can interview the assessor who approved a payment, and the assessor's account becomes evidence, tested like any other testimony.

At machine speed, a weak record leaves nothing to fall back on. No person approved the 214 payments in section 1, so no person can be interviewed about any of them. The agent cannot give a statement. The vendor's and the insured's logs are the only account, and both are open to the three attacks in section 2.3.

At machine speed, human judgement does not disappear. Human judgement moves to the point where the rules are written, before any action takes place. The evidence of that judgement is the rule set itself, fixed by a fingerprint at the time the rule set is put into force. A record that shows which fingerprinted rule set each action was checked against therefore carries the human judgement into every machine-speed decision, without any person being present at the decision.

The next step is therefore not to put people back in front of each action. The next step is to make two things checkable: the rule set the people wrote, and each decision the machine made against that rule set. Section 3 describes the mechanism for both.

## 3. What a checkable record requires

A checkable record of an agent action needs four elements captured at the decision point, a separation between the party that decides and the party that records, and a declared boundary that says what the record is meant to cover. This section defines each requirement once.

### 3.1 Four elements per action

A **proposal** is the action an agent asks to take, stated before anything changes. In the section 1 scenario, a proposal is "pay invoice 4471, amount X, to account Y".

A **rule** is the pre-committed condition the proposal is checked against. In the section 1 scenario, one rule is "payee account must match the account on the approved supplier list". The record identifies a rule by a fixed fingerprint of the rule set in force (a cryptographic hash), so that two parties can confirm they are looking at the same rule set.

A **decision** is the binary answer to the proposal: allow or deny.

A **result** is what actually happened after the decision: the payment executed, the payment failed, or nothing happened.

A record that holds all four elements for one action lets a reader compare what was asked, what was permitted and what occurred. A record that holds only the result, as the internal logs in section 1 do, lets a reader see only what occurred.

The four elements of one action are tied together by a shared reference number, called a **correlation identifier**. In the reference witness, one correlation identifier spans several separately recorded stages of the same action: the request, the evaluation and the execution outcome (\[A2\], section 6.2). An adjuster can therefore retrieve every stage of a disputed payment by one number.

### 3.2 The execution boundary

An **execution boundary** is the point in a system at which a proposal becomes an irreversible change of state: money leaves an account, a contract is sent, a record is overwritten. Before the boundary, an action is a proposal. After the boundary, the action is a fact.

In agentic operations, one action rarely stands alone. One agent's output becomes the next agent's input, and a chain of decisions by several agents can complete within seconds. For example, a buyer's procurement agent can accept a quote, a supplier's agent can confirm the order, and the buyer's payment agent can release funds, each step taken by a different system, possibly owned by a different organisation.

Each step in such a chain crosses its own execution boundary. A loss at the end of the chain raises a question an adjuster has to answer for every link: which agent proposed what, under which rules, and in what order. A record made at each boundary answers that question link by link. Logs held separately by each organisation in the chain answer it only through each organisation's own account, which matters for allocating liability between the parties and for any subrogation that follows.

When the chain runs at machine speed, the order of the links can turn on fractions of a second. Only a record made at each decision point, as the decision is made, fixes that order.

The mechanism places a decision component at the execution boundary. The decision component checks each proposal against a fixed, pre-committed rule set and returns allow or deny before the state changes (\[A3\], section 3). The decision component does not score, rank, recommend or interpret. The decision component returns one of two values.

An allow is returned only when every rule has been evaluated and every rule is satisfied (\[A5\]). A deny is returned when any rule is evaluated and not satisfied.

A deny is also returned when the decision component is running but cannot complete its evaluation, for example because required inputs are missing or its own self-check fails. That case is called an **honest-null deny**: the decision component denies and names the reason it could not evaluate (\[A5\]). An honest-null deny is a recorded decision, not a gap.

A deny means the execution boundary withholds its authorisation for the proposal. A deny does not physically restrain the agent or the people operating it. Whether the action can still happen by some other route depends on whether the execution boundary is the only route to the state change. The record cannot prove that the boundary is the only route. Section 4.3 returns to that limit.

### 3.3 The independent witness

An **independent witness** is a separate component, under separate control, that records each stage of each action as it passes the execution boundary.

The witness records; the witness never decides. The witness specification forbids the witness from modifying decisions, blocking execution, requesting re-evaluation or adding a third decision value (\[A6\]).

The witness never blocks the system it observes. If the witness fails, the observed system carries on unchanged, and the period without a witness appears in the record as an explicit gap (\[A1\], section 2.4). This property is called **witness fail-open**. Witness fail-open is a different property from the honest-null deny in section 3.2: a decision component that cannot evaluate returns a deny and states why, while a witness that fails steps aside and leaves a recorded gap.

Each record the witness makes is called an **evidence object**. Each evidence object holds a fingerprint of the event, not the event's content, so payment details and personal data are not copied into the record (\[A1\], section 3.1). Each evidence object carries the fingerprint of the evidence object before it, so that changing any earlier object breaks every later link in the chain (\[A1\], section 3.2). Each evidence object is signed by the witness with a standard digital signature scheme (\[A1\], section 5.2).

At fixed intervals, typically 30 to 60 seconds, the witness combines a batch of evidence objects into a single fingerprint (a Merkle root) and publishes that fingerprint to a public ledger (\[A1\], section 3.3). The public ledger's timestamp is set by the ledger's own consensus, not by the operator. A record published to the ledger before a dispute cannot later be presented as having been created after the dispute.

### 3.4 Separating the party that decides from the party that records

The witness only answers the three attacks in section 2.3 if the party running the witness is not the party running the decision component or the agent.

The witness specification states that an implementation in which the witness and the enforcement component share operational authority, administrative control or key custody is not a witness architecture (\[A1\], Abstract and section 2.1). The specification further requires that no single role controls evidence generation, evidence storage, the publishing account and the signing keys together (\[A1\], section 9.1).

For an underwriter, separation is the property to test. A witness operated by the insured's own platform team, using keys the platform team can export, is a better internal log. A witness operated by a different party, with keys that party alone holds, is an independent record.

### 3.5 The declared observation boundary

A witness records only what it is connected to. A record can therefore be complete for the systems it watches and silent about systems it does not watch.

The witness architecture handles that limit with a **declared observation surface**: a published list of every point the witness is meant to observe, with a silence threshold for each point (\[A1\], section 3.6). The list is itself fingerprinted and published to the public ledger, and every change produces a new published version (\[A2\], section 4.3.2).

If a declared point stays silent for longer than its threshold, the witness must create a **coverage gap** record automatically (\[A1\], section 3.6). Silence on a declared point is therefore visible in the record. Silence is never smoothed over or filled in.

The declared observation surface turns "we watched everything" into a checkable statement: these points were declared, on this date, with these thresholds, and here is every interval in which a declared point fell silent. A claim of complete coverage without a published declared observation surface is not a supportable claim under the witness specification (\[A1\], section 3.6).

### 3.6 A period statement

The witness repository defines a **coverage certificate**: a statement, issued by the witness for one declared period and one version of the declared observation surface, of which points were declared, what the witness recorded on them, and every interval in which it recorded nothing (\[A7\]).

The coverage certificate carries three counts only: acts witnessed, acts recorded but not witnessed, and gaps. The coverage certificate carries no percentage or score. The period edges must be declared in advance in the declared observation surface, not chosen after the period ends. A change of declared observation surface inside a period splits the certificate in two (\[A7\], decisions CC-2 to CC-8).

The coverage certificate was adopted in the witness repository on 4 December 2026. The certificate is not yet reconciled with the coverage attestation requirement in the witness implementation specification, which still calls for a coverage percentage (\[A2\], section 4.3.3; \[A7\], "Relation to the canon"). Until that reconciliation, the coverage certificate does not by itself satisfy the implementation specification's coverage requirement.

## 4. What the record does and does not establish

A record produced by an execution boundary and an independent witness can establish four things: existence, sequence, integrity and scope. The same record cannot establish correctness, intent or causation. Each of the seven is stated here as a separate claim so that a wording or a claims manual can rely on one without importing the others.

### 4.1 What the record establishes

Each statement in this subsection holds only for a deployment in which the conditions in section 3 are met: the four elements are captured at the decision point, the witness is under separate control, and a declared observation surface is published. Section 4.4 lists where the reference implementation does not yet meet those conditions.

**Existence.** The record establishes that a stated event was observed by the witness at a stated time and recorded as described (\[A1\], section 7.4). For the section 1 scenario, existence means the adjuster can confirm that a proposal to pay invoice 4471 to account Y was observed at the execution boundary.

**Sequence.** The record establishes the order of recorded events. The chain of fingerprints fixes the order within the record, and the public ledger timestamp fixes an outer time limit that the operator cannot move earlier (\[A1\], section 7.4). For the section 1 scenario, sequence means the adjuster can place each payment proposal before or after the 02:14:03 change to the rule set, even though the whole run took eleven seconds.

**Integrity.** The record establishes that recorded events have not been altered since they were recorded, because any change breaks the chain of fingerprints and the mismatch can be detected by any party who recomputes it (\[A1\], sections 3.2 and 7.4). Integrity answers the alteration attack in section 2.3.

**Scope.** The record establishes what the witness was declared to observe, from the published declared observation surface, and every interval in which a declared point fell silent (\[A1\], sections 3.6 and 7.4). Scope answers the selection attack in section 2.3, but only for the declared points.

For each recorded action, the record also establishes which rule set fingerprint the decision component reported and which decision it returned (\[A5\]). Those are recorded facts about what the decision component said. Those facts are covered by existence, sequence and integrity. Those facts are not a finding that the decision component evaluated correctly.

### 4.2 What the record does not establish

**Not correctness.** The record does not establish that an observed event was legitimate or that a decision was right (\[A1\], section 7.4). An allow recorded for a payment shows that the decision component returned allow. An allow recorded for a payment does not show that the payment should have been made.

**Not the correctness of the rules.** The record shows which rule set was applied. The record does not show that the rule set was well drafted. If the insured wrote a rule that permits payments to any account a supplier names by email, the record will faithfully show every payment that rule allowed. The decision of what the rules should say is made by people before execution, and the quality of that decision sits outside the record (\[A9\], "The Constraint Architect").

**Not intent.** The record does not establish whether observed behaviour was deliberate (\[A1\], section 7.4). A deny, a gap or an unusual sequence is evidence of what happened, not of why.

**Not causation.** The record does not establish that one recorded event caused another or caused a loss (\[A1\], section 7.4). In the section 1 scenario, the record can show that a proposal was allowed and that a payment executed. Whether the payment caused the claimed loss remains a matter for the adjuster and, if necessary, a court.

**Not the cause of a gap.** A coverage gap shows that a declared point fell silent. Infrastructure failure, network partition and deliberate disablement all produce the same silence, and the record does not say which occurred (\[A1\], section 3.2).

### 4.3 What the record cannot show at all

**Actions outside the declared observation surface.** The witness records only declared points (\[A2\], section 4.1.6). An agent action taken through a route that is not declared, such as a second API key or a manual bank login, leaves no record and no gap. The declared observation surface limits a claim of completeness to the declared points. The declared observation surface does not prove that no undeclared route exists.

**That invalid actions cannot occur.** The decision component withholds its authorisation when a rule is not satisfied. The record can show every deny. The record cannot show that a denied action did not happen anyway by another route. Whether the execution boundary is the only route to a given state change is a fact about the insured's system design, to be established by inspection, not by the record.

**That the system prevents or polices behaviour.** The mechanism exposes behaviour. The mechanism does not restrain an actor who is willing to act outside it. A carrier relying on the record is relying on visibility, not on prevention.

### 4.4 Where the reference implementation falls short today

The reference implementations of both components have known gaps. The gaps are listed here, in the body, because a governance board deciding whether to rely on the mechanism needs them before the technical appendix.

**Witness key custody is software, not hardware.** The specifications require the witness's signing key to be held and used inside a certified hardware security module, so that the key cannot be copied (\[A1\], section 9.1; \[A2\], section 9.3). The reference witness holds its signing key in software, in its own database, isolated from any observed system (\[A1\], section 3.5; \[A2\], section 9.3). The reference witness therefore does not pass the key-custody test in the conformance checklist and is not described as conforming until it does (\[A1\], section 9.4). A key held in software can, in principle, be copied by whoever controls that software. Until hardware custody is in place, the integrity claim in 4.1 depends on trust in the witness operator's handling of the key.

**The reference gate does not verify its canonical hash at load.** The gate specification requires the decision component to check, at start-up, that its rule set matches the published canonical fingerprint, and to refuse to start on a mismatch (\[A4\], section 2.4). The reference gate carries the rule text verbatim and checks a fingerprint of its own source code at load. The reference gate does not compute or compare the published canonical fingerprint (\[A3\], section 3.2; \[A4\], section 2.4). A rule set fingerprint reported by the reference gate therefore rests on the gate's own report, not on a check against the published commitment.

**No reference gate yet reports to the witness.** The reference witness exposes a dedicated input for decision component events. As of the canonical record, no reference gate calls that input (\[A2\], section 6.2). The four-element record in section 3.1 has been specified and the witness input built, but the two reference components have not yet been run end to end.

**Public ledger anchoring is evidence pending.** The reference witness publishes batch fingerprints to a public ledger test network by default. The production network is a configuration option that has not been run. The operator's record of anchoring on the test network gives no complete ledger transaction identifier, so anchoring by the reference witness is stated as evidence pending (\[A1\], section 3.4).

**Third-party retrieval by reference is gated.** A third party can verify a proof bundle it already holds without an account. A third party holding only a receipt number cannot retrieve the witness's own copy without the owning workspace's sign-in (\[A2\], section 7.2). The specification's requirement that any party can verify without credentials is therefore met for bundles in hand, and not yet met for retrieval.

None of these gaps changes what the specifications require. Each gap changes what a carrier can rely on from the reference implementation today. A pilot under section 6 has to state which of these gaps apply to the deployment being tested.

## 5. How a carrier could use the record

A carrier could use a per-action execution record as the subject of a policy condition: a named body of evidence, for a named period, tied to a named failure mode. A condition written that way describes properties a record must have. A condition written that way does not endorse a product, and any mechanism that produces a record with those properties would satisfy it. This section sets out the market the condition would sit in, the parts of a condition, and the terms a condition could support. Wording design remains for the carrier's own counsel and product governance.

### 5.1 The market already writes affirmative AI cover

Affirmative standalone AI liability cover is available today. The products below are listed to place the condition in a live market, not as a complete survey.

| Provider | Written around | Product and capacity | What it covers, per its own announcement | Source |
| --- | --- | --- | --- | --- |
| Cowbell | Agent action | Cowbell AI Liability Insurance, standalone policy for businesses deploying AI agents, available from 1 January 2027 through wholesale brokers on a non-admitted basis | An "AI Incident" trigger combining first-party loss and third-party claims | [Insurance Business](https://www.insurancebusinessmag.com/us/news/technology/cowbell-launches-standalone-ai-agent-liability-policy-for-smes-596799.aspx), [Insurance Journal](https://www.insurancejournal.com/news/national/2026/11/13/892540.htm) |
| Armilla (Lloyd's coverholder) | Model output, with agent behaviour named in Vanguard AI | AI Liability Insurance, underwritten by certain underwriters at Lloyd's including Chaucer; launched April 2025. Vanguard AI with Chaucer, February 2026 | Affirmative trigger for AI underperformance; Vanguard AI covers loss scenarios driven by model behaviour, including erroneous outputs and AI agent behaviour | [Armilla](https://www.armilla.ai/resources/armilla-launches-affirmative-ai-liability-insurance-with-lloyds-underwriter-chaucer), [Chaucer](https://www.chaucergroup.com/news/press-release-chaucer-and-armilla-ai-launch-vanguard-ai-coordinated-insurance-structure) |
| Testudo (Lloyd's coverholder) | Model output | Standalone generative AI liability, launched January 2026, with Apollo on the panel; Atrium and QBE joined in March 2026 | Third-party claims arising from AI-generated outputs, including legal costs and damages. Testudo has also insured the agents of an AI-native law firm | [Coverager](https://coverager.com/testudo-expands-ai-liability-capacity-with-atrium-and-qbe/), [Atrium](https://www.atrium-uw.com/?p=1741), [Reinsurance News](https://www.reinsurancene.ws/testudo-provides-ai-agent-insurance-to-ai-native-law-firm-crosby/) |
| HSB, part of Munich Re | Use of AI, including AI-controlled equipment | AI Liability Insurance for small and medium businesses, March 2026 | Bodily injury, property damage and advertising injury from AI use that some general liability policies exclude | [HSB](https://www.munichre.com/hsb/en/press-and-publications/press-releases/2026/2026-03-18-introducing-ai-liability-insurance-for-small-businesses.en.html) |
| Munich Re | Model performance | aiSure, AI performance cover written since 2018 | Errors in ongoing AI model performance; offered with Mosaic in a parametric-like structure | [Munich Re](https://www.munichre.com/en/solutions/for-industry-clients/insure-ai.html) |
| Mayflower Specialty with Hadron | Management liability of companies deploying AI | Affirmative AI liability programme, June 2026, issued by Hadron and underwritten by Mayflower | Explicit AI cover across D&O, EPL and E&O | [Business Wire](https://secure.businesswire.com/news/home/20260624288628/en/Mayflower-and-Hadron-Launch-the-First-Dedicated-Affirmative-AI-Liability-Program-in-the-US-Market), [Coverager](https://coverager.com/mayflower-and-hadron-launch-ai-liability-insurance-program/) |

The "Written around" column is this paper's reading of each provider's public description, not the provider's own classification. Only one product in the table, Cowbell's, is described by its provider as built around agent actions. Most affirmative cover is described in terms of model outputs or model performance.

This paper takes the opposite order. An agent's action is the event that changes state and causes loss, and the model's output is one input to that action. A carrier that can underwrite the action, by seeing what was proposed, under which rules and with what result, can treat model behaviour as one cause among several behind a recorded action, rather than as the insured event itself.

As reported by Insurance Business, the Cowbell trigger covers events in which an AI tool exceeds its authorised scope, acts without required approval or fails within established controls ([Insurance Business](https://www.insurancebusinessmag.com/us/news/technology/cowbell-launches-standalone-ai-agent-liability-policy-for-smes-596799.aspx)). Each of those three events is a statement about a proposal, a rule and a decision. Each of those three events is what the record in section 3 is built to capture.

The same report describes Cowbell's underwriting as using factors for AI observability, autonomy and governance. The report does not describe any logging or evidence requirement. \[GAP: no public carrier wording was found that names a per-action execution record as a condition or a rating factor.\]

### 5.2 Exclusions sit alongside affirmative cover

Verisk's ISO made three generative AI exclusion endorsements available for commercial general liability policies from January 2026: CG 40 47, CG 40 48 and CG 35 08 ([MoneyGeek summary](https://www.moneygeek.com/insurance/business/general-liability/generative-ai-exclusion/), [Big "I"](https://www.independentagent.com/vu_resource/verisk-to-roll-out-new-general-liability-exclusions-for-generative-ai-exposures/)). The endorsements are optional. As a result, the same client could carry an AI exclusion with one carrier and none with another ([Insurance Business](https://www.insurancebusinessmag.com/us/news/cyber/ai-exclusions-are-spreading-through-commercial-policies-brokers-warn-clients-to-check-cover-594489.aspx)).

Insurance Business reported a review of state filings that found 2,369 generative AI exclusion records in force across 49 states by mid-2026 ([Insurance Business](https://www.insurancebusinessmag.com/us/news/professional-liability/isos-generative-ai-exclusion-is-already-on-thousands-of-cgl-policies-589971.aspx)). A filing record shows that a carrier may attach an endorsement. A filing record does not show how many policies carry the endorsement. \[GAP: no public source tracks how many policies actually carry the ISO generative AI exclusions.\]

The market is therefore not closing to AI risk. Some lines are writing AI out of silent cover while specialist products write AI back in affirmatively. A condition built on an execution record would sit inside an affirmative product, or in a write-back from an exclusion, rather than replace either.

The ISO endorsements are drafted around generative artificial intelligence: systems that create content such as text, images, audio, video or code ([JD Supra summary](https://www.jdsupra.com/legalnews/the-ai-coverage-gap-what-new-insurance-6589089/)). An agent that pays an invoice or releases funds is taking an action, not only creating content. Whether a loss caused by an agent's action "arises out of" generative AI under those endorsements depends on the wording and the facts. Many agents run on a generative model, so the endorsements may well reach agent actions. \[GAP: no court decision or published coverage position was found on whether the ISO generative AI exclusions apply to losses caused by an agent's actions, as distinct from its generated content.\]

### 5.3 Coverage and the pace of agentic deployment

The published evidence shows strong demand for AI-specific cover. A Geneva Association survey of 600 corporate insurance decision-makers across six large markets, reported by CSIS, found that more than 90 percent want coverage tailored to AI and more than two-thirds would pay at least 10 percent more for it ([CSIS](https://www.csis.org/analysis/insurance-industrys-retreat-ai-threatens-slow-innovation-and-adoption)).

The published evidence also shows warnings that exclusions could slow adoption. CSIS argues that carriers' retreat from AI risk threatens to slow innovation and adoption ([CSIS](https://www.csis.org/analysis/insurance-industrys-retreat-ai-threatens-slow-innovation-and-adoption)). Korn Ferry reports experts saying that companies that feel too exposed may have to reduce their AI use until coverage becomes available ([Korn Ferry](https://www.kornferry.com/insights/this-week-in-leadership/ai-mistakes-will-insurance-cover-the-cost)). Both statements are forecasts, not measurements.

Gartner predicts that over 40 percent of agentic AI projects will be cancelled by the end of 2027, and gives escalating costs, unclear business value and inadequate risk controls as the reasons ([Gartner](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)). Gartner's stated reasons do not include insurance.

On the demand side for standalone cover, a Lockton practice leader is reported as saying that flexible technology E&O wordings have reduced the incentive to buy standalone AI cover, and that interest has yet to turn into accelerating purchases ([actuary.info](https://actuary.info/insights/cowbell-standalone-ai-agent-liability-policy-smes-ai-incident-trigger-january-2027)).

[GAP: no published measurement was found showing that agentic AI deployment has slowed or contracted because cover is unavailable. The link between coverage and deployment is, on current evidence, a forecast and a stated buyer need, not an observed contraction.\]

### 5.4 Why a condition rather than an endorsement

A condition states what the insured must maintain and produce. An endorsement of a technology states that a named product is acceptable. A condition is the better fit for three reasons.

A condition can be written in terms of properties: four elements per action, separate control of the witness, a published declared observation surface. Any mechanism with those properties satisfies a property-based condition, so the carrier is not tied to a single vendor's product.

A condition can be tested at claim time against the record itself. A claims handler can check whether the evidence named in a condition exists and verifies, without relying on the insured's or a vendor's account.

A condition leaves insurability with the carrier. The record narrows what is disputed in a claim. The carrier still decides whether to write the risk, on what terms and at what price.

### 5.5 Parts of a condition

A condition built on the record would name three things.

**Named evidence.** The condition would list the evidence the insured must be able to produce for actions on declared surfaces: the per-action records of proposal, rule set fingerprint, decision and result, linked by correlation identifier; the declared observation surface versions in force; a period statement of witnessed acts, unwitnessed acts and gaps; the public ledger references for the batches concerned; and the witness's public verification key.

**Named period.** The condition would tie the evidence to periods declared in advance, aligned to the policy period. A period statement under section 3.6 has edges declared before the period begins and is split by any change of declared observation surface. Declared-in-advance edges stop either party choosing a favourable window after a loss.

**Named failure mode.** The condition would name the events it applies to, in record terms. Examples include an action executed with no recorded allow; an action executed after a recorded deny; an action executed under a rule set fingerprint other than the one declared at proposal; and a declared surface silent beyond its threshold.

### 5.6 Terms that could hang on the record

The following uses are options for a carrier's wordings and product governance teams to evaluate. None has been tested in a live wording. \[GAP: no claim has yet been adjusted on a record of this kind.\]

**Reinstatement.** A carrier that applies an AI exclusion could reinstate cover for actions on declared surfaces for which the named evidence exists and verifies. The reinstatement would turn on the existence of the record, not on what the record shows about the merits of the loss.

**Exclusion or reduced terms for unrecorded routes.** A carrier could treat actions taken through routes outside the declared observation surface differently from recorded actions. A product governance board would need to consider whether that treatment is fair to an insured whose witness failed through no fault of its own. Because the witness steps aside when it fails, a witness outage leaves a declared gap rather than a blocked business, and the gap itself is in the record.

**Aggregation.** A carrier could define one AI incident by reference to the record, for example as every action allowed under the same rule set fingerprint between two recorded changes of that rule set. In the section 1 scenario, that definition would decide whether 214 payments are one incident or many, from a recorded fact rather than an argued one.

**Timing.** A carrier could fix the date of an action against retroactive dates and policy periods by the public ledger timestamp of its batch. The ledger timestamp is set by the ledger, not by either party (\[A1\], section 3.4).

**Controls condition.** A carrier that already requires the insured to maintain declared AI controls could test compliance against the rule set fingerprints in the record. A change to the rules shows up as a change of fingerprint at a recorded time.

**Claims cooperation.** A carrier could require the insured to produce a proof bundle for disputed actions within a set period after notification. The carrier, or the carrier's expert, could then verify the bundle without the insured's or the vendor's systems (\[A1\], section 5.3).

### 5.7 What a condition does not do

A condition built on the record does not make a risk insurable. A condition built on the record does not reduce the frequency of agent errors. A condition built on the record does not prove that an insured's rules were well chosen. The condition changes the evidence on which a claim is decided, from testimony to a record both parties can check.

## 6. The pilot: Phase 1

A Phase 1 pilot has one job: to show that a record with the properties in section 3 can be produced in a live insured operation, and that a party with no access to the insured's or the vendor's systems can check it. Phase 1 does not test whether the record improves loss experience, pricing or claims cost. Those questions need volume and time that one pilot cannot supply.

### 6.1 Scope

Phase 1 covers one insured, one agent workflow and one execution boundary. A workflow that moves money or commits the insured to a third party, such as the accounts payable agent in section 1, gives the clearest test, because each action has an unambiguous state change.

Phase 1 runs for a fixed period with edges declared in advance in the declared observation surface. The declared observation surface lists the execution boundary's event stream and every other route by which the agent can cause the same state change, as far as the insured can identify those routes.

Phase 1 has three parties with separate roles. The insured operates the agent and the decision component. A separate party operates the witness and holds the witness's signing key. The carrier, or an expert the carrier appoints, acts as the verifier and has no access to either the insured's systems or the witness's systems beyond what any member of the public has.

Phase 1 records allows, denies and honest-null denies, and records the result of each allowed action. Phase 1 does not require any action to be blocked that the insured's current process would let through. The decision component applies the rules the insured already operates, written down and fingerprinted at the start of the period.

### 6.2 What Phase 1 has to prove

Phase 1 succeeds if each of the following can be shown by the verifier from the record alone.

1. **Completeness of the four elements.** For a sample of actions chosen by the verifier, the record holds the proposal, the rule set fingerprint, the decision and the result, linked by one correlation identifier.
2. **Integrity.** The verifier recomputes the chain of fingerprints for the sample and finds no break, and checks each signature against the witness's published key.
3. **Anchoring.** The verifier finds each sampled batch fingerprint on the public ledger, with a ledger timestamp after the recorded event time.
4. **Declared gaps.** The verifier finds every interval in which a declared point was silent beyond its threshold, and the period statement shows the same gaps.
5. **A staged dispute.** The verifier is given a staged claim, built on the section 1 pattern, and answers the five questions in section 1.3 from the record without asking the insured or the vendor for information. The verifier then lists which questions the record answered and which it did not.
6. **A staged outage.** The witness is stopped for a defined interval during the period. The agent keeps running. The record shows the outage as a gap with both edges, and the agent's operation is unaffected.
7. **A staged inability to evaluate.** A required input to the decision component is withheld for a defined interval. The record shows honest-null denies with their reason code for that interval, not a gap.

Items 6 and 7 together show that the two failure behaviours in section 3 are distinct in the record: the witness stepping aside produces a gap, and the decision component being unable to evaluate produces a recorded deny.

### 6.3 What Phase 1 has to declare

Phase 1 reports which of the gaps in section 4.4 apply to the deployment tested. At minimum, the report states:

- whether the witness's signing key was held in certified hardware or in software;
- whether the decision component verified its rule set against a published canonical fingerprint at start-up;
- whether batch fingerprints were published to a production ledger or a test network;
- whether the verifier could retrieve records by reference or only check bundles supplied to it;
- every route to the state change that the insured identified but did not declare, and why.

A Phase 1 report that omits any of these declarations is incomplete, whatever its results.

### 6.4 What Phase 1 deliberately does not cover

**Loss experience.** One insured over one period cannot show whether recorded operations have better or worse losses. Phase 1 makes no claim about frequency or severity.

**Pricing and premium effect.** Phase 1 produces no rating input. Any effect on terms is a matter for the carrier after more than one pilot.

**Rule quality.** Phase 1 tests whether the rules in force were recorded and applied as recorded. Phase 1 does not test whether the insured's rules were the right rules.

**Prevention.** Phase 1 does not test whether the decision component stops losses. Phase 1 tests whether the record shows what the decision component decided.

**Undeclared routes.** Phase 1 cannot find routes the insured did not identify. The declared observation surface states what was watched, and the pilot report states what was knowingly left out.

**Multiple insureds and accumulation.** Phase 1 does not test how records from many insureds could be compared or aggregated, or how a common failure across insureds would appear.

**Enforcement beyond current practice.** Phase 1 does not tighten the insured's rules. A later phase could, once the record has shown where the current rules leave actions unrecorded or unchecked.

### 6.5 Outputs

Phase 1 produces four documents: the declared observation surface versions in force, the period statement for the pilot period, the verifier's report on items 1 to 7 in section 6.2, and the declaration list in section 6.3. A carrier's product governance board can review those four documents without reviewing any software.

## Annex: the three operational states

The decision component at the execution boundary is always in one of three states: running and evaluating, running and unable to evaluate, or not running. Each state leaves a different mark in the record. An adjuster who knows the three marks can tell from the record which state applied to a disputed action. The states and their marks are defined in the gate output matrix (\[A5\]).

| State | What the decision component issues | What the witness records | What an adjuster sees |
| --- | --- | --- | --- |
| 1. Running and evaluating | Allow, when every rule is evaluated and satisfied; deny, when any rule is evaluated and not satisfied | A decision record holding the decision, the rule set fingerprint and the result for each rule; a deny also names the rule that failed | A recorded decision per action, with the rule set that produced it |
| 2. Running and unable to evaluate | Deny, marked as evaluation unavailable, with a reason code naming why evaluation could not complete | A deny decision record carrying the reason code and a flag that retry is permitted; no gap record | A recorded deny that says the rules were not evaluated, and why |
| 3. Not running | Nothing | A gap record covering the period in which the decision component issued nothing | A bounded interval with no decisions in it, marked as a gap |

### State 1: running and evaluating

In state 1, the decision component evaluates every rule against the proposal. The decision component returns allow only when all rules are evaluated and all are satisfied (\[A5\], "The Core Rule"). A deny is recorded with the same integrity protections as an allow (\[A5\], "Normal — DENY").

State 1 is the only state in which the record shows rules being applied to a proposal.

### State 2: running and unable to evaluate

In state 2, the decision component is running but cannot complete its evaluation. The gate output matrix lists three reason codes for state 2: the component's self-check failed, no rule declaration is loaded, or required live inputs are missing (\[A5\], "Honest-Null DENY"). A timeout from which the component can still respond is treated the same way (\[A5\]).

In state 2, the decision component returns a deny and names the reason code. The deny is a recorded decision. The deny is never recorded as a gap (\[A5\]).

For an adjuster, state 2 answers a question that an outcome-only log cannot: whether the controls were running but blind. A run of state 2 denies with the reason "required live inputs missing" shows that the rules were not evaluated, for a stated reason, during a stated interval.

### State 3: not running

In state 3, the decision component issues nothing, neither allow nor deny. The gate output matrix specifies that, with no allow received, nothing commits, and the commit path records its own hold (\[A5\], "The Core Rule"). The witness records the interval as a gap in the evidence chain. The gap record is a witness record, not a decision (\[A5\]).

Whether the commit path in a given insured's system actually holds when no allow arrives is a property of that system's design, not of the record. The record shows the absence of decisions. The record does not show that no state changed during the absence. A state change that occurred during a state 3 interval through an observed route would appear as a result with no decision attached. A state change through an undeclared route would not appear at all.

### The witness's own outage

The three states above describe the decision component. The witness has a separate failure: the witness itself stops. When the witness stops, the observed system carries on unchanged, and the decision component's own state is unaffected (\[A5\], "Sidecar unavailable"; \[A1\], section 2.4). The record shows an evidence chain gap for the interval, with its start, duration and resumption point recorded on recovery (\[A1\], section 3.2).

A witness outage and a state 3 gap both appear as gaps. The record can distinguish them where the witness records its own liveness. \[GAP: the witness repository's worked period statement records no witness outage, because its example witness keeps no liveness record (\[A7\], worked example).\]

### Summary of marks

- A decision with rule results means state 1.
- A deny marked "evaluation unavailable" with a reason code means state 2.
- A gap with no decisions inside it means state 3 or a witness outage.
- A result with no decision attached, on a declared route, means a state change the decision component did not authorise in the record. The record cannot say how that state change occurred.

## Technical appendix: named artefacts

This appendix is for engineers. The appendix names the specifications and reference implementations behind the mechanism described in sections 3 and 4, and records three places where the source documents disagree with each other. The body of the paper refers to these artefacts by reference number only.

### A. Reference numbers used in the body

| Ref | Artefact | Location | Version used |
| --- | --- | --- | --- |
| \[A1\] | CVS Architecture: the Cryptographic Verification Sidecar (witness architecture specification) | [Evidence-Sidecar `BUILDER/CVS_ARCHITECTURE_v3_5.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/BUILDER/CVS_ARCHITECTURE_v3_5.md) | v3.5, Evidence-Sidecar main at `fc52c50b` |
| \[A2\] | CVS Implementation (witness implementation specification) | [Evidence-Sidecar `BUILDER/CVS_IMPLEMENTATION_v2_10.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/BUILDER/CVS_IMPLEMENTATION_v2_10.md) | v2.10, `fc52c50b` |
| \[A3\] | 512 Architecture (gate architecture specification) | [512 `BUILDERS/512_ARCHITECTURE_v4_2.md`](https://github.com/JonathanMastersWatson/512/blob/main/BUILDERS/512_ARCHITECTURE_v4_2.md) | v4.2, 512 main at `9357bae` |
| \[A4\] | 512 Implementation (gate implementation specification) | [512 `BUILDERS/512_IMPLEMENTATION_v3_7.md`](https://github.com/JonathanMastersWatson/512/blob/main/BUILDERS/512_IMPLEMENTATION_v3_7.md) | v3.7, `9357bae` |
| \[A5\] | Gate Output Matrix | [Evidence-Sidecar `02_EVIDENCE_MODEL/GATE_OUTPUT_MATRIX.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/02_EVIDENCE_MODEL/GATE_OUTPUT_MATRIX.md) | `fc52c50b` |
| \[A6\] | Witness Runtime Interface | [Evidence-Sidecar `witness-runtime/WITNESS_INTERFACE.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/witness-runtime/WITNESS_INTERFACE.md) | `fc52c50b` |
| \[A7\] | Coverage Certificate | [Evidence-Sidecar `evidence-spec/COVERAGE_CERTIFICATE.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/evidence-spec/COVERAGE_CERTIFICATE.md) | Adopted 4 December 2026, `fc52c50b` |
| \[A8\] | Decisionless input and Action Object profile `cvs-action-1.1` | [Evidence-Sidecar `witness-runtime/DECISIONLESS_INPUT.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/witness-runtime/DECISIONLESS_INPUT.md), [`evidence-spec/ACTION_OBJECT_SCHEMA.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/evidence-spec/ACTION_OBJECT_SCHEMA.md) | `fc52c50b` |
| \[A9\] | *Uninsurable by Design: Why AI Systems Fail at the Point of Execution*, J. M. Watson | Author's white paper, not published at a stable URL | March 2026 |
| \[A10\] | Adapter Contract | [Evidence-Sidecar `witness-runtime/ADAPTER_CONTRACT.md`](https://github.com/JonathanMastersWatson/Evidence-Sidecar/blob/main/witness-runtime/ADAPTER_CONTRACT.md) | `fc52c50b` |

### B. The mechanism's names

**512** is the Commit Gate: the decision component at the execution boundary in section 3.2. Its rule set is seven invariants, committed by the SHA-256 fingerprint `7B08C024B77A24830C15E7952D6E54BED383AA960F4C74A71FF95CE51F4D80F5` over `512-core/KERNEL/512-kernel-padded.txt` in the 512 repository (\[A3\], section 3.2).

**CVS**, the Cryptographic Verification Sidecar, is the independent witness in section 3.3. CVS is specified in \[A1\] and \[A2\].

The reference Commit Gate is the TypeScript library `kernel-512`. Release 1.4.0 is the archive of record. Release 1.3.2 runs in the 512 Handshake service (\[A4\], section 0.1).

The reference CVS witness is ESP-CVS. ESP-CVS exposes the Commit Gate input `POST /cvs/512/events` under contract `512-witness/1`, and other inputs listed in \[A2\], section 4.1 (\[A2\], section 6.2).

### C. Gate output values and reason codes

The gate issues `ALLOW` or `DENY` only. An honest-null deny carries `deny_cause: evaluation_unavailable`, `retry_permitted: true`, and one of three reason codes in `failure_cause`: `DENY-NULL-KERNEL-SELF-CHECK`, `DENY-NULL-NO-DECLARATION` or `DENY-VI-LIVE-INPUTS-MISSING` (\[A5\]). A gap record is a witness record and is never a gate output (\[A5\]).

The witness-layer `gap_reason` list in the Evidence Object schema is `WITNESS_UNAVAILABLE`, `ANCHOR_DELAYED`, `STORAGE_OUTAGE`, `HASH_MISMATCH`, `RUNTIME_RESTART`, `CHAIN_CONTINUITY_BREAK` (\[A2\], section 9.8).

The coverage certificate version string is `cvs-coverage-certificate-1.0`; gap marker types are `surface_silence` and `witness_outage`; counts are `witnessed`, `unwitnessed` and `gaps` (\[A7\]).

### D. Corrections where the sources contradict each other

The source documents disagree in three places. This paper follows the reading set out below in each case.

**D1. Key custody in the reference witness is software, not hardware.** The signing sequence in \[A1\], section 3.5 shows the witness signing with a key held in a hardware security module, and the sidecar-compromise defence in \[A1\], section 8 states that private keys never leave the hardware module. The witness interface in \[A6\] requires signing via a hardware module. The reference witness signs with Ed25519 using a key held in software custody in its own database (\[A1\], section 3.5 divergence note; \[A2\], section 9.3). The hardware statements describe the specification. The software statement describes the reference witness as built. This paper treats the reference witness as software custody, and therefore not conforming on the key-custody row of \[A1\], section 9.4.

**D2. The reference gate does not verify its canonical fingerprint at load.** \[A4\], section 9 states that the gate verifies its specification fingerprint against the canonical commitment at start-up, and the status note in the same section says the reference gate "verifies its own source checksum at load". \[A3\], section 3.2 states that the reference gate "does not yet verify this hash at load". The two statements are reconciled by \[A4\], section 2.4: the reference gate checks a source-manifest checksum over its seven check functions, and nothing under `implementation/` computes or compares the canonical commitment `7B08C024...80F5`. This paper treats the reference gate as not verifying its canonical fingerprint at load. The fix is carried as kernel 1.4.1, after the seal (\[A3\], section 3.2).

**D3. One correlation identifier spans several stages.** \[A4\] and \[A5\] describe one `correlation_id` linking the three observation points of one proposal. The minimum boundary event in \[A6\] carries `proposal_id` and `decision_id` and no `correlation_id`. The reference witness's Commit Gate input accepts `request`, `evaluation` and `execution_outcome` as separate stages under one `correlation_id`, with an identical retry treated as the same submission (\[A2\], section 6.2). The decisionless action profile `cvs-action-1.1` keys each action by the pair (`correlation_id`, `emission_sequence`) (\[A8\]), and boundary events by the pair (`correlation_id`, stage) (\[A10\], section 4). This paper therefore treats a correlation identifier as the reference that groups the stages of one interaction, not as a unique key for a single record. A single record is identified by the correlation identifier together with its stage or emission sequence.

### E. Other reference implementation status

- No reference gate calls `POST /cvs/512/events`: at 512 commit `25cdeb8`, nothing under `implementation/` emits to it (\[A2\], section 6.2).
- ESP-CVS anchors to the XRP Ledger on testnet by default; mainnet has not been run; anchoring is evidence pending (\[A1\], section 3.4).
- Receipt retrieval by reference in ESP-CVS requires the owning workspace's sign-in; carried as open item B1 (\[A2\], section 7.2).
- The coverage certificate is not yet reconciled with the coverage attestation in \[A2\], section 4.3.3, which still requires a coverage percentage; \[A2\], section 4.3.3 stands as written until a new version of \[A2\] reconciles it (\[A7\], "Relation to the canon").

## Sources and declared gaps

Market facts were checked against the pages below on 4 December 2026. Mechanism facts are taken from the specifications listed in the technical appendix, section A, at the commits stated there.

### Market sources

- [Armilla launches affirmative AI liability insurance with Lloyd's underwriter Chaucer](https://www.armilla.ai/resources/armilla-launches-affirmative-ai-liability-insurance-with-lloyds-underwriter-chaucer), Armilla, April 2025
- [Chaucer and Armilla AI launch Vanguard AI coordinated insurance structure](https://www.chaucergroup.com/news/press-release-chaucer-and-armilla-ai-launch-vanguard-ai-coordinated-insurance-structure), Chaucer, February 2026
- [Testudo expands AI liability capacity with Atrium and QBE](https://coverager.com/testudo-expands-ai-liability-capacity-with-atrium-and-qbe/), Coverager, March 2026
- [Atrium commits capacity to generative AI liability insurance](https://www.atrium-uw.com/?p=1741), Atrium, March 2026
- [HSB introduces AI liability insurance for small businesses](https://www.munichre.com/hsb/en/press-and-publications/press-releases/2026/2026-03-18-introducing-ai-liability-insurance-for-small-businesses.en.html), HSB, 18 March 2026
- [Insure AI and aiSure](https://www.munichre.com/en/solutions/for-industry-clients/insure-ai.html), Munich Re
- [Mayflower and Hadron launch the first dedicated affirmative AI liability program in the US market](https://secure.businesswire.com/news/home/20260624288628/en/Mayflower-and-Hadron-Launch-the-First-Dedicated-Affirmative-AI-Liability-Program-in-the-US-Market), Business Wire, 24 June 2026
- [Mayflower and Hadron launch AI liability insurance program](https://coverager.com/mayflower-and-hadron-launch-ai-liability-insurance-program/), Coverager, June 2026
- [Cowbell launches standalone AI agent liability policy for SMEs](https://www.insurancebusinessmag.com/us/news/technology/cowbell-launches-standalone-ai-agent-liability-policy-for-smes-596799.aspx), Insurance Business, November 2026
- [Cowbell AI Liability Insurance announcement](https://www.insurancejournal.com/news/national/2026/11/13/892540.htm), Insurance Journal, 13 November 2026
- [Verisk to roll out new general liability exclusions for generative AI exposures](https://www.independentagent.com/vu_resource/verisk-to-roll-out-new-general-liability-exclusions-for-generative-ai-exposures/), Big "I"
- [Your business insurance may have dropped AI coverage in January 2026](https://www.moneygeek.com/insurance/business/general-liability/generative-ai-exclusion/), MoneyGeek
- [AI exclusions are spreading through commercial policies](https://www.insurancebusinessmag.com/us/news/cyber/ai-exclusions-are-spreading-through-commercial-policies-brokers-warn-clients-to-check-cover-594489.aspx), Insurance Business, 2026
- [ISO's generative AI exclusion is already on thousands of CGL policies](https://www.insurancebusinessmag.com/us/news/professional-liability/isos-generative-ai-exclusion-is-already-on-thousands-of-cgl-policies-589971.aspx), Insurance Business, 16 September 2026

Sources on agent-specific cover and the pace of deployment (sections 5.1 to 5.3):

- [Testudo provides AI agent insurance to AI-native law firm Crosby](https://www.reinsurancene.ws/testudo-provides-ai-agent-insurance-to-ai-native-law-firm-crosby/), Reinsurance News
- [The AI coverage gap: what new insurance exclusions mean for your business](https://www.jdsupra.com/legalnews/the-ai-coverage-gap-what-new-insurance-6589089/), JD Supra
- [The insurance industry's retreat from AI threatens to slow innovation and adoption](https://www.csis.org/analysis/insurance-industrys-retreat-ai-threatens-slow-innovation-and-adoption), CSIS, 2026
- [AI mistakes: will insurance cover the cost?](https://www.kornferry.com/insights/this-week-in-leadership/ai-mistakes-will-insurance-cover-the-cost), Korn Ferry
- [Gartner predicts over 40% of agentic AI projects will be canceled by end of 2027](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027), Gartner, 25 June 2025
- [Cowbell standalone AI agent liability policy](https://actuary.info/insights/cowbell-standalone-ai-agent-liability-policy-smes-ai-incident-trigger-january-2027), actuary.info, November 2026

### Declared gaps

| Gap | Where it matters |
| --- | --- |
| No public carrier wording was found that names a per-action execution record as a condition or rating factor | Section 5.1 |
| No public source tracks how many policies carry the ISO generative AI exclusions; only filing records are reported | Section 5.2 |
| No court decision or published coverage position was found on whether the ISO generative AI exclusions apply to losses caused by an agent's actions | Section 5.2 |
| No published measurement was found showing that agentic AI deployment has slowed or contracted because cover is unavailable | Section 5.3 |
| No claim has yet been adjusted on a record of the kind described | Section 5.6 |
| The reference witness's worked period statement records no witness outage, because its example witness keeps no liveness record | Annex |
| The practitioner case in \[A9\] is the author's own account and has not been independently published | Section 2.2 |
| The reference gate and reference witness have not yet been run end to end | Section 4.4 |
