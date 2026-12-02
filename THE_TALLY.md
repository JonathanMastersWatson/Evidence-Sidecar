# The Tally

**Status:** Named and ruled by the operator, 2026-12-01. Concept document — no build commissioned yet.

## The name

For roughly seven hundred years, England's Exchequer recorded debts on a tally stick: a hazel stick notched to show the amount owed, then split lengthwise down the grain. The creditor kept one half — the **stock**. The debtor kept the other — the **foil**. When the debt came due, the two halves were fitted back together. If the notches lined up, the record was true. If either party had shaved a notch, the halves betrayed it at once.

The tally stick is the receipt before paper: a record whose proof does not live with either party, but in the *match* between two halves held by parties who do not have to trust each other. "Stockholder" survives in our language because of the half the creditor held.

## The decision

The next CVS witness to be built is called **the Tally**, and it is built into a payments platform.

A payment is the act where the tally pattern matters most. Two parties, one act, and neither side's word should be enough. Today's payment records fail that test: the platform keeps the ledger, the platform does the count, and each party is handed a statement it cannot independently check — a record issued by one side, held by one side, provable by no one else.

The Tally rebuilds the split stick:

- The **proof** of the payment and the **receipt** of the payment are two halves of one record.
- Each party holds its own half.
- Verification — **to tally** — is fitting the halves together. They match, or they do not. Anyone holding a half can run the check, without the platform's permission and without trusting the platform's arithmetic.

## The vocabulary

Ruled by the operator, 2026-12-01:

- **The Tally** — the witness platform. The next CVS.
- **Split** — the receipt. One payment produces one split: two matched halves of a single record.
- **Stock** — the half held by the party who paid out.
- **Foil** — the counter-half, held by the other party.
- **To tally** — to verify: bring the halves together and check that they match.

A payment on the Tally does not get "a receipt." It gets split.

## Relationship to CVS

CVS already separates the **proof** (the human-grabbable record of an act, produced by the acting system) from the **receipt** (the witness's measurement of that proof's exact bytes, pointing back at it). The Tally carries that separation into payments and gives it its native shape:

- The proof/receipt pair *is* a split — two halves, issued to two parties, each meaningless as sole evidence and conclusive when tallied.
- The witness asserts the match of the halves. It does not assert the truth of the price, the goods, or the parties' intent — the same witness boundary CVS holds everywhere: the witness measures bytes and matches records, nothing more.
- A payment that cannot be split — one side holding the only copy — is declared as what it is: an unwitnessed act, a gap in the record, never silently treated as proven.

## Why payments

Every other governed act in this architecture — a fetch, a bind, a licence — ends in an obligation, and obligations settle in money. A payments platform witnessed this way closes the loop: the act is governed by 512, witnessed by CVS, and its settlement is itself a witnessed act whose proof either party can tally. The record is the count. Nobody has to trust a pool, a statement, or a platform's arithmetic.

## Open questions (operator's to settle)

- How the Tally sits beside the second CVS already planned for HOOMI — the same build, or its own.
- The payments platform's shape: rails, custody, and where the platform's own hands begin and end.
- Which half is issued first, and what a split declares when one half is never claimed.

## Provenance

Named 2026-12-01 by Jonathan Watson, after the medieval split tally. The vocabulary in this document is the operator's ruling, recorded the same evening. This document explains a name and a shape; it commissions nothing.
