# Math Learning Hub design
Use the existing navy, teal and light backgrounds, responsive controls, visible keyboard focus, and Chinese, English and bilingual labels. Draw geometry in SVG with equal horizontal and vertical coordinate scales. Encode meaning with labels and outlines as well as color.

Chapter 5 shares a compact chapter navigation, current-section marker and previous/next links. Use teal for bases, blue for lateral faces, orange for perpendicular prism height h, purple for triangle altitude, ochre for added or cut regions, and red with text for errors. Distinguish measures through labels, right-angle marks or line styles as well. Reuse the mathLabLanguage preference with zh, en and bi. Interpret the legacy both value as bi. Translation should rerender the same mathematical state, including responses and progression.

## Reference and shared implementation

Use the audited local Chapter 5 integration as the visual reference. Section 5.3 sets the workspace pattern (white header, compact section tabs, pale work area, separated controls, navy primary buttons and teal accents); Chapter 5 Review sets the practice composition (question, representation, one answer area and feedback). Keep a full-width canvas for tasks such as algebra card sorting and multiplication grids. Fit the core model above the fold where possible. On narrow widths, stack the work and controls in reading order.

- [Design tokens](../assets/shared/design-tokens.css) provide the four font stacks, color, role sizes, leading, weight, borders and layout metrics. Baseline measurements include 16 px UI, 22 px/39.6 px normal-weight equation, 44 px control targets, 10 px buttons, 20 px workspace corners and 1320 px page width.
- [Lab components](../assets/shared/lab.css) cover tabs, selected/disabled/hover/focus states, controls, panels, feedback, metrics, practice and responsive workspace columns. Chapter 6 owns its grid and drag geometry only.
- [Lab shell](../assets/shared/lab-shell.js) renders language controls and chapter links from metadata; it shares chapter navigation, previous/next markup and the language preference with Chapter 5. Keep mathematical state owned by the active exercise.
- Use the [typography standard](MATH_TYPOGRAPHY_STANDARD.md) for mathematical display and the [Visual Reference Gallery](../labs/design-reference/index.html) for component acceptance.

## Chapter Review controls

Place the active question or example above the fold where practical. Use a
compact filter disclosure, collapsed initially on every viewport. Keep the
active filter count visible beside Filters. Show the result total once, in the
current-position control. Keep numerals and identifiers singular in bilingual mode.
The filter controls and their clear action apply immediately.

Use one question navigation row with Previous, the current position and Next.
The current position opens a searchable list. Keep the active question visible,
retain its identity when the result list changes and disable stepping at the
ends. Anchor desktop panels below the toolbar and keep touch layouts in page
flow. Use visible keyboard focus, translated controls and standard touch target
sizes. Teacher mode collapses secondary panels and keeps an exit control.

Use the question-first layout for Notes Examples and Past Paper Questions
across all chapters. Show difficulty on past papers with its number and name,
identify estimates and keep the grading controls separate. The compact toolbar
is followed by one source line with the bookmark where applicable, then the
original question or figure, answer area, and solution or marking scheme.
Keep source details in one disclosure, closed initially. Secondary metadata,
headings and transcriptions belong in that disclosure when the original crop
contains the question. In teacher mode, keep the source, original question,
question navigation and direct reveal controls available during projection.

### Shared chapter layout

Teachers should reach a named lesson directly from the grade directory or a search by printed section number or topic. Use the school's printed chapter order. Keep recent links local to the browser and limited to curriculum paths. Never store an answer, ink or a pinned view in that list.

Use the shared Lab Shell with a home link, grade directory, three languages and presentation control above chapter navigation. Show one localised section title, a choice of activities when available, and the workspace. Underline the current section in teal, use a soft teal background for the active language and navy for the selected activity. Expose choices with aria-current or aria-pressed. Keep the current section visible on a narrow screen. Chapter Review retains its compact question-first toolbar. Geometry, algebra and statistics retain layouts appropriate to the object being manipulated.
