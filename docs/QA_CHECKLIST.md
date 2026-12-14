# Interactive lab QA

Run a complete teacher demonstration with one shared screen. Check that no student device or answer submission is needed to change examples, show reasoning and return to the givens. Where an individual activity is offered, test its distinct mathematical decision. Verify ink undo, clearing after a move, a frozen before-view during a live drag, removal on activity change, and return to independent practice. Run `tests/browser-teacher-projection.cjs` and `tests/browser-teacher-library.cjs` against a local preview. Set `MLH_FULL_LIBRARY=1` for all lesson and review routes. Testing the common controls never establishes mathematical coverage of each lesson.
Check source scope, independent mathematics, input boundaries, original and transformed coordinates, generated questions, user feedback, keyboard and pointer controls, language modes, and browser layouts at phone, tablet and desktop widths. Record actual evidence and distinguish simulated viewport checks from physical device tests.

For chapter integration, verify B and P across the rendered lesson adapters, V = Bh and total area = 2B + Ph, net hinge invariants, zoom and rotation, grading state during language changes, legacy language values, and previous/next links at phone, portrait tablet, landscape tablet and desktop widths. Record unresolved visual and physical device checks explicitly. Require teacher approval before deployment.

Audit all assessment templates for required givens and permitted methods separately from numerical validity. Run at least 100 reproducible samples per template and review five representative worked examples per type. Inspect the rendered diagrams in a browser.

For direct manipulation, record the classroom interaction budget and check valid,
invalid, repeated and cancelled operations, undo/redo/reset and returning to the
task after a language change. Verify exact symbolic equivalence, submitted form,
and out-of-scope or unsupported input separately. Label simulated and physical
device evidence accurately.

For visual updates, capture same-width baseline and candidate screenshots at normal zoom. Verify computed roles, resolved fallbacks, superscript/fraction/radical clipping, signed cards, formula wrapping and selected/disabled/focus states. Open the reference gallery and distinguish simulated viewport checks from independent desktop OS, Safari and physical touch-device acceptance.

For school-based Review, check school year, form, term, assessment type, source
version, page order, complete question crop, answer pairing, independent math,
original marks and classification before admitting each record to local review.
Check publication eligibility separately. Test canonical-paper deduplication,
topic joins, multi-tag marks, filters, image zoom, answer reveal, teacher
override, bookmark and error recovery, draft retention under language changes,
and end-to-end original mock scoring. Document which historical records,
downloaded files and physical devices were actually tested. Verify restricted
paths are unavailable to the static build and inspect the local server's
loopback and response configuration.

Before publishing the approved public subset, compare the manifest and
its referenced files with the approval list. Verify the static routes for
each public crop and the related solution in each tested chapter. Review
the publication tree for private source IDs, Drive URLs, raw assessment
files and review evidence. Classroom reveal timing is a UI check.

For the shared Review controls, test a fresh open on phone, iPad-sized portrait
and landscape, and desktop with filters collapsed and counts accessible in the
compact toolbar.
Check immediate application, dependent options, clearing, and zero results.
Run one case where the selected record survives a filter change and one where
it falls back to the first match. Test adjacent navigation and the inline
searchable jump list with keyboard and touch-sized targets, including first and
last positions. Check that list search leaves the result total intact and
that archival difficulty labels come from verified metadata or show Unclassified. Collapse teacher
controls during an active question and confirm selection, draft, progress and
solution access still follow the active mode. Repeat the critical operations
after a language switch and retain actual browser evidence.

For the S1 Chapters 7–14 preview, run the seeded regression suite with
`node --test tests/*.test.cjs` and use `python3 scripts/serve-school-review.py --port 4210`
for classroom and private-bank browser checks. See the [verification report](audits/S1_CH07_14_REVIEW_QA.md)
for viewports, bank coverage and limits of the assessment.

## Progressive Reveal

Check the opening problem, diagram or raw quantities before interacting.
Verify that planned deductions, formulae and answers are initially concealed.
Show each relationship and cycle its valid cases. Check only the relevant
overlay appears. Reveal the measures and conclusion once, then drag or change
a condition and check every visible value and the applicability of the
conclusion. Check independent labels, show/hide, Undo and Redo, clean Reset,
language and teacher mode changes, and preservation of current practice.
Distinguish feedback needed to manipulate the object from optional teaching
evidence. Save screenshots of the key states and identify the tested browser,
visible viewport and physical device coverage.

For a [multi-agent batch](MULTI_AGENT_DEVELOPMENT_WORKFLOW.md), collect separate
mathematics and browser review verdicts on the exact candidate. Keep each
finding's reproduction, fix and retest together. After at most three rounds,
retain the evidence and disposition of every unresolved major finding.
