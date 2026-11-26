# S1 Chapter 6 review — direct manipulation and mathematical QA

## Original issues and reproduction

- 6.1: generate `−8/2` under “Is this a polynomial?”; answer Yes. The earlier feedback stopped at “is a monomial,” leaving the correct Yes unexplained. The existing regression checks both classifications and the explanation that a monomial is a one-term polynomial.
- 6.1: the previous number checker converted rational input to floating point and compared with a tolerance. That failed to enforce literal rational equality by design. The exact comparison now cross-multiplies numerator and denominator using BigInt and rejects zero denominators.
- 6.1: a correct reorder still needed “Check order”; negative substitution needed a prediction selection and repeated Reveal clicks before any total appeared. Both representations now update directly. The preview had browser-native HTML dragging, without a touch-safe pointer implementation. Shared pointer dragging replaces that path.
- 6.1: the S1 grade page resolved its relative link under `forms/labs`. Grade-page links now resolve relative to the project root, while home links stay project-relative.
- Baseline contained no 6.2, 6.3 or chapter-review implementation. The fixed identities supplied in the request were used as baseline controls for the new work, not counted as pre-existing faults.

Source and scope appear in the [blueprint](../blueprints/S1_6_DIRECT_MANIPULATION.md). Checked the linked document text and local PDF notation and diagrams, including order examples, index multiplication and the multiplication grid. Zero from complete cancellation is allowed. The degree of the zero polynomial is absent from graded work.

## Independent examination

The generator expands into signed terms and collects them by exponent pair. The validator recursively accumulates BigInt coefficients in a dense table and convolves the tables for products. It solves unknowns by independently deriving the constant and multiplier of the target coefficient. Polynomial responses are parsed as a flat, collected sum and compared by coefficients. Order of terms and of variables is free. Brackets and duplicate exponent pairs remain unfinished forms. 6.1 retains its own scope and structural validators. Fixed checks include the negative-constant classification, all supplied addition/multiplication expressions and three negative-substitution sign cases.

| Type | Worked-method review |
|---|---|
| Degree | For mixed powers, count the index sum within each term, then take the largest. Keep a nonzero constant at degree 0. |
| Substitution | Bracket signed values. Evaluate powers before applying the outside coefficient. Add the signed values. |
| Like terms | xy and yx have identical index pairs; x²y and xy² do not. |
| Combine | Add signed coefficients of each matching pair. A zero coefficient removes that term. |
| Addition | Remove positive outer brackets without changing any sign, then collect. |
| Subtraction | Reverse all signs in the second bracket; e.g. −(x² − 5x + 3) becomes −x² + 5x − 3. |
| Nested | Propagate both outer and inner signs: 2x − [(3x − 2) − (5x + 1)] becomes 4x + 3. |
| Unknown in subtraction | In (ax + b) − (kx + d), the coefficient of x is a − k. Matching it gives one integer k. |
| Monomial product | Multiply signed coefficients and add exponents separately for each variable. |
| Distribution | Apply the outside signed term to every term, including the constant. |
| Binomial multiplication | Record each ordered pair once, then collect the product terms. |
| Square | The two cross products both occur. (2x + 3y)² has 6xy twice before collecting. |
| Mixed | Fully distribute each product before subtracting or adding. Then collect. |
| Unknown in multiplication | In (ax + b)(dx + k), match ak + bd to the supplied x coefficient. Nonzero a guarantees a unique k. |

`node --test tests/*.cjs` passed. The existing 6.1 catalogue ran 100 cases on each of 13 types. The new catalogue used seed 20261126 and 100 cases on each of 14 types, including distinct variable order, non-equivalence, repeated terms and incomplete brackets. Total Chapter 6 seeded cases: 2,700.

## Classroom operation budget and browser evidence

| Action | Before | Observed after |
|---|---|---|
| Reorder signed card | Drag, then check | One drag; entire formula and ordering feedback update. Undo took one click. |
| Change a substitution | Select, choose prediction, advance to total | One slider gesture; formula and result update. One click hides the result. |
| Combine or cancel | No baseline implementation | One drag. 2x and −2x disappeared; 3x² and 2x² merged to 5x². |
| Group like terms | No baseline implementation | One drag starts a group, one drag per added item. The group containing 2x and −2x displays 0. |
| Remove an outer bracket | No baseline implementation | One drag for a plus, minus or nested group. |
| Distribute across a trinomial | No baseline implementation | One drag produced three products. Repeating it kept the count at three. Switching to one-term mode yielded only the chosen cell. |
| Expand and collect a square | No baseline implementation | One fill click gives four products; one drag combines the two cross terms. |
| Vary an area split | No baseline implementation | One drag changed 12 + 15 to 15 + 12, both totaling 27. Undo and redo each took one click. |
| Change example or reset | No baseline implementation for 6.2/6.3 | One click. |

Actual browser mouse drags exercised unlike terms and an outside drop, plus cancellation, combining, bracket removal, distribution, sorting and area. Browser also checked undo, redo, reset, keyboard on the substitution slider, and preservation of working expressions and answers after language changes. Viewports 390, 768, 1024 and 1440 px on all four entry pages had no horizontal document overflow. Physical iPad and mobile touch have not been exercised. Touch dispatch uses the same pointer path, and tap alternatives are available. An attempted direct keyboard action on the SVG divider did not reach it in the test browser; the divider also has a standard HTML slider as an accessible alternative. Tested its ArrowRight interaction in the browser and confirmed the two subareas changed while the total remained 27. Verified all four links resolve at the project root from the S1 grade page.

- [Combine](../evidence/s1-6-direct/combine.jpg)
- [Product grid](../evidence/s1-6-direct/grid.jpg)
- [Substitution](../evidence/s1-6-direct/substitution.jpg)
- [Phone and review](../evidence/s1-6-direct/phone-review.jpg)
- [Viewport measurements](../evidence/s1-6-direct/viewports.json)

Classroom actions update immediately. Guided modes support whole-group and one-term operations. Independent submission controls only reveal the worked answer after the final submission. This is a local review build, pending teacher and physical-device acceptance.
