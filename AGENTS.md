# Math Learning Hub

Before designing or changing any teaching Section, read and follow
`docs/NOTES_TO_INTERACTIVE.md`. Its Blueprint and evidence requirements are
mandatory. Notes establish curriculum scope; they are not a script to digitize.

Read the relevant full school Notes and record source/version and missing figures.
For S5 and S6 sections without student Notes, the teacher authorises the school's
publisher textbook or its corresponding teaching materials as the content source.
Match the book, chapter and section to the current school scheme. Record the edition
or other verifiable version, pages inspected and whether the text or a companion
resource was available. Create original teaching figures and practice.
Preserve existing useful interactions and unrelated work. Do not equate deployment,
syntax checks or a working animation with educational completion.

The 2026-11-24 Chapter 5 audit is recorded in `docs/audits/` and the 5.3 redesign
is review-only. See `docs/SECTION_STATUS.md` for evidence and remaining review.
Do not deploy that redesign to production GitHub Pages without subsequent user
authorization. Keep unrelated pending S1 Chapter 1–4 work separate.

For 3D teaching models, follow [the geometry rendering standard](docs/GEOMETRY_RENDERING_STANDARD.md)
and use `assets/geometry-renderer.js` for camera and projection math.

Before changing any section, read the [product specification](docs/PRODUCT_SPEC.md),
[design system](docs/DESIGN_SYSTEM.md), [lesson blueprint](docs/LESSON_BLUEPRINT.md),
[QA checklist](docs/QA_CHECKLIST.md), and [roadmap](docs/ROADMAP.md), alongside
the existing notes and geometry standards. Chapter 5 deployment requires manual
acceptance of the integrated version before publishing.

For assessment, read [the assessment design standard](docs/ASSESSMENT_DESIGN_STANDARD.md)
and [the curriculum knowledge map](docs/CURRICULUM_KNOWLEDGE_MAP.md).
Use separate mathematical and pedagogical checks before exposing generated items.

For all S1–S6 sections, apply the [direct manipulation standard](docs/INTERACTION_DESIGN_STANDARD.md)
and [classroom mode standard](docs/CLASSROOM_MODE_STANDARD.md). Assess classroom
interaction cost and validate mathematics independently of answer generation.

All future S1–S6 Sections must use the [Design System](docs/DESIGN_SYSTEM.md),
[Math Typography](docs/MATH_TYPOGRAPHY_STANDARD.md), shared Lab Page Shell and UI
components. Keep new section design work focused on mathematical content and
interactions. Explain the reason and impact of any platform-wide design change
before making it.

For school-based Chapter Review work, follow the [question bank standard](docs/QUESTION_BANK_STANDARD.md),
[topic classification standard](docs/TOPIC_CLASSIFICATION_STANDARD.md) and
[Chapter Review standard](docs/CHAPTER_REVIEW_STANDARD.md). Retain the [source inventory
and pairing method](docs/SOURCE_CATALOG.md) and [processing procedure](docs/PAST_PAPER_PROCESSING.md).
Keep school Drive sources read-only and all unreleased original material and
derived crops outside the published site and out of Git. Do not count located
papers or pending question candidates as audited questions.

Publish only the school-approved subset of reviewed records and their authorised
question and answer crops to the relevant `school-review/sN/` directory. Approval
for earlier grades does not extend to new papers. Keep complete papers, exact
Drive identifiers and links, and internal audit evidence under `.school-bank/`.
Classroom mode changes presentation only. Anything included in the static site
can be retrieved directly by the public.

Use the shared [question-first presentation](docs/CHAPTER_REVIEW_STANDARD.md#question-first-presentation)
for Notes Examples (S1–S3 only) and Past Paper Questions (S1–S6). Remove
generated chapter mocks from all review paths, including fallbacks. Preserve
independent practice in teaching sections. Label paper difficulty on the five-level
scale and distinguish estimates from measured rates. Keep one compact source
line, one visible question-position counter
and a closed Question Info disclosure. Preserve original questions and
structured metadata, and keep teacher projection focused on the original
question, source, navigation and solution reveal.

Use Progressive Reveal in all teaching workspaces. Start with the minimum
mathematical evidence needed for observation. Show the currently taught
relationship and give teachers direct control over later labels, deductions and
solutions. Keep teaching disclosures separate from the model, camera and
independent practice. Use the Initial State, Student Observation, Direct
Manipulation, Reveal State and Mathematical Conclusion fields in each Lesson
Blueprint. Verify clean reset, live revealed values and preserved state using
the [classroom standard](docs/CLASSROOM_MODE_STANDARD.md#progressive-reveal)
and [QA checklist](docs/QA_CHECKLIST.md).

For multi-section development and quality audits, use the
[multi-agent development workflow](docs/MULTI_AGENT_DEVELOPMENT_WORKFLOW.md)
and the project skill at `.agents/skills/math-learning-hub-workflow/SKILL.md`.
Coordinate the instructional designer, implementation engineer, mathematics
reviewer, and UI and pedagogical reviewer. Reviewers independently operate the
local candidate and report reproducible findings directly to the engineer.
Limit each batch to three review and repair rounds. Record evidence and any
unresolved release blocker. Keep the candidate local until the teacher accepts
that version and authorizes deployment.

For every new or reworked teaching interaction, delegate a detailed implementation prompt to the instructional designer subagent. The coordinator reviews and records the prompt before coding begins. Follow the [handoff requirements](docs/MULTI_AGENT_DEVELOPMENT_WORKFLOW.md).

Apply the [project management and teaching quality standard](docs/PROJECT_MANAGEMENT_STANDARD.md) to all S1–S6 work. Track classroom learning evidence separately from software acceptance.
