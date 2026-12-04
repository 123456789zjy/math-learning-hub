# S3 2.5 · Conversion between Numbers in Different Numeral Systems

Instructional designer v1, 2 December 2026. Proposed local route `labs/s3/chapter-02/2.5-base-conversion/`. The 48-page school S3 Ch02 student notebook (PDF revision 12 September 2025) lists this separate section on p.2; pp.38–39 convert whole binary numbers to denary and compare numbers written in different bases. Pp.40–41 and p.48 show repeated division by two, stopping when the quotient is less than 2 and reading the final quotient followed by the remainders bottom-up. P.46 exercises whole binary numbers and powers of two. The 2026–27 scheme names 2.4 (non-foundation) and moves to the chapter summary without a separate 2.5 row. Use Notes numbering and avoid inventing extra teaching periods. Fractional place values are taught in 2.4; repeated-division tasks here use nonnegative whole numbers. No conversion between other bases or repeated multiplication of fractional parts is in this section. All required table cells, arrow direction and final remainder examples were legible.

## F325 · Reconstruct a whole number from its remainders

| Field | Implementation prompt |
|---|---|
| Initial State | Show original 26₁₀, an empty repeated-division table with headers (dividend, quotient, remainder) and an empty row of binary places. Pose “After the first division by two, which digit have you already determined?” Hide every computed row, suggested ordering and final numeral. |
| Student Observation | Invite predictions for the units bit based on parity and for the position of the first computed remainder. Make a case where reading top-to-bottom changes the value. |
| Direct Manipulation | At every row the learner constructs q and selects r∈{0,1} for n=2q+r. They may take pairs from a quantity or enter q and r directly; retain their trial and show what it reconstructs on a deliberate guided check. A valid row makes q available as the next dividend and creates one physical remainder card, tied to the row. At final q=1 put that final quotient in its own card. The learner arranges those cards high-to-low in the numeral; an alternative legitimate method places each newly discovered bit from the units column leftward as it is found. Keep set bits and zero placeholders visible. Include a reverse task selecting weights for a given binary numeral, using the 2.4 board idiom. |
| Reveal State | Independent controls show the 2q+r witness for the current row, label each remainder with its power-of-two position, and show the reconstructed denary value on a student's proposed digit order. Final answer/remainder ordering remains a distinct teacher disclosure. Changing any upstream row invalidates dependent rows and cards together. |
| Mathematical Conclusion | The first remainder is the units bit because n=2q₁+r₀. Substituting q₁=2q₂+r₁ shows that r₁ counts twos; later remainders count later powers. Reading the final quotient followed by earlier remainders in reverse chronological order reconstructs the starting whole number. |

**Testable paths.** For 26, rows (n,q,r) are (26,13,0), (13,6,1), (6,3,0), (3,1,1). Include terminal quotient 1, giving 11010₂ = 16+8+2. Reading r₀,r₁,r₂,r₃ then the last quotient produces 01011₂ = 11. Ask the student to use the reconstruction to diagnose this mismatch. If a pupil offers (13,5,3), the equality holds but the remainder is invalid. If they offer (13,6,0), the remainder is legal but the equality fails. Keep each diagnostic distinct. A student using place-value decomposition may select weights in any order, e.g. 16→8→2 or 2→16→8, as long as the final sum is 26. A single undo reverses a row/card placement; after editing earlier work no unreconciled downstream digits survive. Inputs 0 and 1 have immediate one-digit representations and need no division. Include even numbers, odd numbers, powers of two, internal zeros and equality across bases. Reject negative and noninteger inputs in the division activity without altering its current integer.

**Independent practice.** Foundation: convert 100101₂ into denary → 32+4+1=37. Application: convert 74₁₀ to binary → 1001010₂; accept harmless leading zeros when the question asks for a value, require minimal notation when explicitly requested. Challenge: choose <, = or > between 111001₂ and 57₁₀ and justify the comparison using selected place weights. Equality follows from 32+16+8+1. Include examples whose printed string length suggests the wrong comparison. Validate each provided numeral against its shown base, preserve zeros in the draft and score a multi-part item after one submission. Use exact integer reconstruction independent of the conversion loop.

**Acceptance and delivery.** Build 26 using both methods with the final ordering hidden. Try each inconsistent row, top-down ordering, a power of two (16→10000₂), then 1 and 0. Test upstream edits, keyboard slot assignment, touch, undo/redo, fresh targets and language changes during an incomplete table. Use shared shell, real subscripts and glossary 商 / quotient, 餘數 / remainder, 個位 / units place. Check the original and reconstructed values are visible together at 390/768/1024/1440 px. The maths reviewer independently solves from public givens and checks comparison equality; the pedagogical reviewer seeks the moment when the student explains the reading direction without a revealed arrow. 

## Chapter 2 original mock

Use the common question-first Chapter Review, with a finite original mock, one question position, one source line and a closed information panel. These six original prototypes cover the Notes. Treat any records from school assessments separately under the question-bank standards. Use a fresh set for independent review and withhold solutions until submission.

| Section | Original prototype | Independent check |
|---|---|---|
| 2.1 | Simplify (−2r³)²r⁴. | 4r¹⁰; both copies include −2. |
| 2.2 | Express (3a⁻²b)⁻² with positive indices, a,b≠0. | a⁴/(9b²). |
| 2.3 | Express −0.00009998 to three significant figures in scientific notation. | −1.00×10⁻⁴, rounding across the decade boundary. |
| 2.3 | A strip is 0.48 m long. It is cut into lengths of 6.0×10⁻⁴ m. Express the number in scientific notation to two significant figures. | 8.0×10² pieces, using the same unit before division. |
| 2.4 | Write a binary numeral for 2³ + 2⁰ + 2⁻³. | 1001.001₂. |
| 2.5 | Compare 110010₂ and 49₁₀; then write the larger value in denary. | 110010₂ > 49₁₀ since its occupied weights sum to 32+16+2=50. |

Check an unanswered item, a correct equivalent form, a normalized but incorrectly rounded coefficient, leading/trailing zeros in the relevant context, question navigation and final score in a real browser. The trial question for the chapter is whether learners can use place value to explain a negative exponent and independently reverse a whole-number conversion.

Coordinator accepted v1 on 2 December 2026. Checked 26 = 2·13 = 16 + 8 + 2, reverse reading 01011₂ = 11 and the terminal quotient. Programme the 0 and 1 cases directly.
