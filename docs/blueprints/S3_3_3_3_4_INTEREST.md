# S3 3.3–3.4 · Which balance earns the next interest payment?

Instructional designer handoff v1, 2 December 2026. Read the complete ICY school S3 Ch03 *Percentages (II)* PDF (revision 1 October 2025, 48 pages); see the [source and percentage-change design](S3_3_1_3_2_PERCENTAGE_CHANGE.md). The current scheme assigns two periods for simple interest, three for compound interest and one for revision. These are fictional, fixed-rate mathematical contracts. Use the school's per-period/nominal annual conventions and the stated rounding only.

## P333 · Build a simple-interest timeline (3.3)

Route `labs/s3/chapter-03/3.3-simple-interest/`. Notes pp.30–31 define principal, interest and fixed principal per period, including months as fractions of a year. Pp.32–36 cover amount and inverse rate/time; pp.37–38 use a withdrawal and redeposit with a new contract. Prerequisites are multiplicative percent, units of time and solving simple linear equations.

| Field | Engineer-facing contract |
|---|---|
| Initial State | Contract A displays a starting principal of $1,200 and a simple annual rate of 5%; show two year slots and separate labelled regions for principal and earned interest. No future total, formula or recommended deposit is visible. |
| Student Observation | “After year one, I have more money. Which amount is used to calculate the second year's interest in *this* contract?” Ask learners to predict $60 or $63 and name the source of the difference. |
| Direct Manipulation | Place a reference token from the original principal or current amount onto the selected year's interest slot. A wrong reference is an explicit testable hypothesis; show the interest it would predict when checked, alongside the contract condition. Advance by full years or drag a marker to an exact number of months (keyboard equivalent). In the transfer scenario, drag the matured amount to a *new* deposit tray; it becomes the new starting principal only from that time. |
| Reveal State | Distinct controls reveal the period's reference, accumulated interest, and amount/equation. Keep previous-contract interest separate from the new deposit. Changing time updates current outputs. Reset restores a fresh contract, no hypotheses and no reveals. |
| Mathematical Conclusion | Simple interest I=P r t with rate r in decimal units matching t; A=P+I. The base remains fixed during one contract. A full withdrawal and redeposit starts a new contract with a new base. |

At the opening, year 1 and 2 each earn $60; the final amount is $1,320. A nine-month holding yields $45 and $1,245, using t=9/12. For P=$1,000, two years at 4% simple then full reinvestment at 5% simple for one year, the intermediate $1,080 becomes the new principal and final amount is $1,134. Treat time 0 and rate 0 correctly; avoid inverse generators that divide by either. Show the requested currency and rounding. Allow exact fractions for time where meaningful.

**Independent practice.** Foundation: $900 at 4% simple for six months → $18 interest and $918 amount. Application: $2,400 becomes $2,580 after three years simple → 2.5% p.a.; the denominator is P×t, not A. Challenge: a deposit grows for two years at 3% simple, then the entire sum for one year at 5% simple. Final amount $2,226 → original $2,000, by two divisions. Distinguish interest-only answers from total amounts, and months treated as years from a wrong base. Accept exact equivalent percentages with the declared input convention.

## P334 · Change the compounding calendar (3.4)

Route `labs/s3/chapter-03/3.4-compound-interest/`. Notes pp.39–40 introduce capitalisation and calculate amount/interest separately. Pp.41–42 compare annual, half-yearly, quarterly and monthly periods with an annual quoted rate. Pp.43–45 reverse principal/rate, pp.46–47 compare offers and p.48 summarizes. The same principal, duration and annual nominal rate must remain fixed when the student tests payment frequency.

| Field | Engineer-facing contract |
|---|---|
| Initial State | Show $1,000, a 12% nominal annual rate, a one-year timeline and the selected annual calendar. Invite a comparison with half-yearly. Conceal final balances, effective rates and chosen winner. |
| Student Observation | “If a year is split into two periods, what must change about the rate per period? What becomes the second period's base?” |
| Direct Manipulation | Place annual, half-yearly, quarterly or monthly tick cards on the year strip. Let the learner match period count and rate cards (e.g. 2 and 6% for half-yearly), then move the first period's interest into the next starting balance. A trial leaving the earned interest apart shows the simple-interest counterfactual. Wrong pairings stay inspectable with a prompt to check the number of periods in one year. A stage marker chooses which opening principal and interest contribution to inspect. |
| Reveal State | Show calendar/period-rate correspondence, the selected period's opening balance and interest, or the full amount difference and compound formula. Make each disclosure independent. Ticks, rates, timeline and capitalisation stay synchronized when the calendar changes. |
| Mathematical Conclusion | If P is principal, r the nominal annual decimal rate, m periods/year, t years and mt an integer, A=P(1+r/m)^(mt). The current period earns interest on all earlier capitalised amounts. I=A−P. Frequency changes both the per-period rate and the exponent. |

One annual period gives $1,120.00; two half-years give $1,060 then $1,123.60; four quarters give $1,125.51 to cents. A 12%-each-half-year claim yields a different annual contract. For r=0, calendars tie. For one compounding period simple and compound at matching period rates agree. Assign fractional durations only if corresponding to complete periods or clearly label a different simple-interest context. Preserve full precision internally and round only the requested final measure. An amount and an interest question must not share a validator that ignores P.

**Independent practice.** Foundation: $800 at 5% annually for two years gives $882 amount and $82 interest. Application: $2,000 becomes $2,101.25 after one year compounded half-yearly; find the nominal annual rate. One half-year factor = √(2101.25/2000)=1.025, so the rate is 5% p.a. Challenge: for $2,000 and one year, compare 6.05% compounded annually ($2,121.00) against 6% compounded quarterly ($2,122.73, nearest cent). Require the plan plus comparative amounts or a positive difference of $1.73. Preserve true ties or avoid accidental ties after displayed rounding. Feedback should distinguish comparing nominal rates only, using the annual rate every period, reporting interest in place of amount, and rounding each period.

## Original chapter mock

Use the shared question-first presentation and separate finite mock submission. Six original prompts below sample the scope; all figures can be made from original bars/timelines.

| Skill | Original prompt | Independent check |
|---|---|---|
| 3.1 Successive | A reading climbs 50% then falls 40%. Find the signed net change. | 1.5×0.6=0.9; −10%. |
| 3.1 Components | Groups have sizes in ratio 1:3; first grows 40%, second falls 8%. | Weighted rate is +4%. |
| 3.2 Inverse decay | After two 20% falls, a quantity is 448. Find its original size. | 448÷0.8²=700. |
| 3.3 Fractional time | Find the simple interest on $2,500 for nine months at 4% p.a. | $75. |
| 3.4 Frequency | Find just the interest on $1,600 at 8% nominal p.a. for a year, compounded half-yearly. | 1600(1.04²−1)=$130.56. |
| 3.3/3.4 Compare | With $500 at 10% annually for two years, how much more interest is earned under yearly compounding than simple interest? | $105−$100=$5. |

**Shared verification.** Use the common shell and math typography, Principal / 本金, Amount / 本利和, Interest / 利息, per annum / 每年 and compounded quarterly / 每季複利一次. Independent practice requires one deliberate submission, direct access and meaningful error diagnosis. Verify interests, rates, time-unit changes, funds transfer, preservation of a draft, no premature disclosure and legal input bounds. Undo/redo a money transfer or calendar change as one action; reset to the clean opening, preserving the separate practice workflow. Reviewers test keyboard/touch at four standard widths and solve practice independently by building period-by-period balances. For classroom evidence, hide all results and ask learners in each model to point to the actual base for period two and explain why changing the calendar affects it.

Coordinator decision, 2 December 2026. Approved v1 for local implementation. Independently checked the sample outcomes, subgroup weights, duration conventions and the separation of a trial reference from the actual contract or scenario. Preserve the unrounded mathematical chain until the final requested unit.
