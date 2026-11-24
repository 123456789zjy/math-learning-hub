# S1 5.3 · Discover Prism Volume

Local review version, 2026-11-24. Production GitHub Pages has not been changed.

## Run and review

From the repository root: `python3 -m http.server 4203 --bind 127.0.0.1`.
Open `http://127.0.0.1:4203/labs/s1/chapter-05/5.3-volume-of-prisms/`.
No build step or new external dependency is required. Existing navigation targets
the same production route; use the local URL to review this unpublished version.

## Design

- Layers: predict a target, build layer by layer, isolate or hide one layer, record examples.
- Equal volume: shared-scale rectangle/triangle prisms, fixed-volume and free comparison, live B–h graph, counterexamples.
- Two heights: independent triangle base/altitude and prism height, geometric labels, correct and mistaken calculations, t=h exception.
- Conservation: real container dimensions, volume-derived depths, transfer, capacity and spillage ledger. Assumes constant density without evaporation or shrinkage.
- Separate practice: 13 generated structures, three cognitive levels, MC and direct input, diagrams and diagnostic feedback.

Traditional Chinese, English and bilingual views preserve models and the current
question. Drag, wheel, pinch handlers, keyboard rotation/zoom and resets are
provided. The old ungrounded marble animation and star-shaped CSS fill are removed.
`i18n.js`, `lang-data.js`, `language.css` and `extras.css` are legacy files retained
for history; the new entry page does not load them.

## Source structure

- `model.js`: pure dimensions, polygon area, prism geometry, conservation, question generation and grading; Node-compatible.
- `geometry.js`: orthographic rendering, common scale, anchored dimensions, rotation and input handling.
- `app.js`: interaction state, translated text, controls, predictions, practice and animation lifecycle.
- `styles.css`: responsive classroom/student layout.

Run `node tests/s1-5-3-model.test.cjs` from the repository root.
See [Blueprint](../../../../docs/blueprints/S1_5_3_VOLUME_OF_PRISMS.md),
[verification](../../../../docs/audits/S1_5_3_REDESIGN_VERIFICATION.md) and
[permanent standards](../../../../docs/NOTES_TO_INTERACTIVE.md).
