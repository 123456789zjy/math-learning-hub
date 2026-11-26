# Chapter 5 baseline and Chapter 6 visual acceptance

Status: local review. Baseline commit before this task was `2e86ac0`. The local Chapter 5 integration set the reference. 5.3 was selected for its compact header and chapter row, distinct workspace and controls, legible readout and touch-sized buttons. Chapter 5 Review was selected for its task-first layout and single answer/feedback area.

## Observed before and measured after

| Role | 5.3 baseline | Chapter 6 baseline | Chapter 6 candidate |
|---|---|---|---|
| UI | 16 px, weight 400, Inter/PingFang TC/Noto Sans TC/Arial stack | system-ui, 16 px/24.8 px | Shared 16 px UI, 25.6 px leading and Chapter 5.3 stack |
| Formula | 22 px/39.6 px, normal, Cambria Math/Cambria/Georgia | 41.6 px/64.48 px at desktop, Cambria/Georgia | 22 px/39.6 px for readouts and practice; primary role clamps to 23–33 px |
| Header/navigation | White masthead, bordered nav, previous/next links | Inline title, plain chapter links | Shared white masthead, chapter navigation, section title, previous/next |
| Workspace | Pale operation area and distinct white controls | Flat panels and larger equation blocks | Shared border, 20 px panel corners, pale formula surfaces, compact controls. Substitution and area use adaptive columns; sorting and product grids retain a full-width work area. |
| Practice | Task, representation, one submission and feedback | Inconsistent headings, difficulty and input style | Shared panel, difficulty buttons, mathematical input and feedback colors; existing answer types and gating |
| Drag cards | Geometry models and distinct layer markings | Separate 1.5 rem card style | 23 px normal-weight math with shared baseline, focus, drop highlight and matching drag preview |

All five Chapter 5 pages and all four Chapter 6 pages were visited before work and again after. Recordings use a common 1440×1000 viewport at browser default zoom for comparison. [Computed baseline](../evidence/design-unification/before.json) · [Computed candidate](../evidence/design-unification/after.json).

The browser probe compared text width plus ink bounds across candidate font stacks with two distinct fallbacks. The original 5.3 formula sample matched Georgia; the new formula sample matched the bundled STIX Two Text. The Traditional Chinese sample matched PingFang TC and the browser's sans-serif fallback in this environment. The Latin UI family was unresolved by this metric comparison, so its computed family list is recorded rather than claiming a uniquely identified face. All three web fonts reported loaded. The gallery deliberately forces the bundled fallback and rendered an italic variable, stacked fraction and native MathML root. [Probe](../evidence/design-unification/font-probe.txt).

## Before / after screenshots

| Page | Baseline | Candidate |
|---|---|---|
| 5.1 | [Before](../evidence/design-unification/before-05-5.1-polygons-and-areas.jpg) | [After](../evidence/design-unification/after-05-5.1-polygons-and-areas-1440.jpg) |
| 5.2 | [Before](../evidence/design-unification/before-05-5.2-prisms.jpg) | [After](../evidence/design-unification/after-05-5.2-prisms-1440.jpg) |
| 5.3 reference | [Before](../evidence/design-unification/before-05-5.3-volume-of-prisms.jpg) | [After](../evidence/design-unification/after-05-5.3-volume-of-prisms-1440.jpg) |
| 5.4 | [Before](../evidence/design-unification/before-05-5.4-surface-area.jpg) | [After](../evidence/design-unification/after-05-5.4-surface-area-1440.jpg) |
| Chapter 5 Review | [Before](../evidence/design-unification/before-05-review.jpg) | [After](../evidence/design-unification/after-05-review-1440.jpg) |
| 6.1 | [Before](../evidence/design-unification/before-06-6.1-polynomials.jpg) | [After](../evidence/design-unification/after-06-6.1-polynomials-1440.jpg) |
| 6.2 | [Before](../evidence/design-unification/before-06-6.2-addition-and-subtraction.jpg) | [After](../evidence/design-unification/after-06-6.2-addition-and-subtraction-1440.jpg) |
| 6.3 | [Before](../evidence/design-unification/before-06-6.3-multiplication.jpg) | [After](../evidence/design-unification/after-06-6.3-multiplication-1440.jpg) |
| Chapter 6 Review | [Before](../evidence/design-unification/before-06-review.jpg) | [After](../evidence/design-unification/after-06-review-1440.jpg) |

## Regression

- `node --test tests/*.cjs`: 5 suites passed, including both Chapter 6 suites (2,700 seeded cases) and the Chapter 5 geometry/assessment regressions.
- Actual browser checked four Chapter 6 pages at 390, 768, 1024 and 1440 px, plus the five Chapter 5 desktop pages. All navigation counts matched and no whole-page horizontal overflow was recorded.
- Classroom browser checks: 6.1 stacked fractional coefficient, signed drag reorder/undo and bracketed negative substitution; 6.2 cancel, undo, redo, nested signs, and state across language switch; 6.3 distribute and collect square cross terms. The tablet-sized 1024×768 multiplication viewport showed the grid (bottom 460) and result (bottom 644) together. [Multiplication](../evidence/design-unification/regression-multiplication-1024.jpg) · [Substitution](../evidence/design-unification/regression-substitution-1024.jpg).
- Practice browser check: switch difficulty, choose square, enter an answer, switch to English, submit once and change to bilingual. Prompt, entered answer and worked feedback were preserved. Also operated the UI in Traditional Chinese.
- Gallery: checked normal-weight numbers, italic variables, display operators, fraction rules, nested superscripts, roots, long multi-variable expression and geometry labels. Checked 390 px without horizontal overflow. [Desktop](../evidence/design-unification/gallery-1440.jpg) · [Phone](../evidence/design-unification/gallery-390.jpg).

The tested browser was the desktop in-app browser with viewport simulation. Windows, independent Safari, physical iPad/iPhone/Android and touch hardware remain pending. Review deployment is pending teacher approval.
