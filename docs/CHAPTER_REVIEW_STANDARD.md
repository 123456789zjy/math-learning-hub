# Chapter Review

The Review is a chapter-level destination. The student entry point is
`review/?form=S1`, with a grade selector followed by chapters in curriculum
order. S1–S3 offer **筆記例題 / Notes Examples** and **歷年真題 / Past papers**.
S4–S6 offer past papers only. Use the curriculum's printed chapter numbers
even when the teaching sequence differs. Open available papers by default
when a chapter lacks eligible examples. Show an empty state if no record
qualifies. Keep topic reports and presentation under Tools. Retain section
practice in lessons. Remove original mocks from navigation, legacy deep links,
tools, error handling and empty states. An actual completed school mock
belongs to past papers with its original source label.

- **Notes Examples:** questions explicitly headed *Example* or *Examples* in the designated Notes,
  original crops where applicable, reversible reveal and links to a section
  lab and matching papers when available. Exclude *E.g.* even if present in a
  legacy bank. A shared heading can govern several printed numbers. Give
  each its own record, keeping the subparts and common evidence together.
- **Frequently Tested Topics:** counts of verified paper occurrences, distinct
  papers by assessment type, format, checked marks, linked sources and local
  completion state. A zero in a partially audited chapter describes the
  available data only.
- **Past Paper Questions:** filters for section, topic, year, assessment, format,
  bonus, completion, mistakes and bookmarks. Original crops can be opened at
  full size. Keep the original numbering, options and marks. Reveal the matched
  marking scheme after a recorded attempt or on teacher command.
- **Difficulty** follows the [DSE Practice Hub](https://123456789zjy.github.io/dse-maths-practice-hub/)
  labels 1 基礎, 2 初階, 3 中階, 4 進階 and 5 挑戰. Provide immediate filtering
  in all three languages. A published correct rate in percent gives cutoffs
  80, 60, 40 and 20 in descending order. With no rates, show an explicit
  estimate based on the task, method and dependent steps, or the printed
  paper section and position in the original MC block. Never use the
  filtered position. Check repeated questions for consistent estimates.
  Difficulty has no effect on marking or a student's results.
- Admit only papers originally sat by the selected form. Apply the
  [source-grade check](QUESTION_BANK_STANDARD.md#original-sitting) before
  chapter counts, topic reports, filters, saved work and resume. Never offer
  an option to mix grades. An empty set is valid.
  Unallocated MC count towards correct items only. Keep their feedback
  separate from the total marks and report them in Question Info.

Use the shared Lab design tokens, typography and language preference. Preserve
the active tab, filters, question, reveal and draft state through language
changes. Store answer status and bookmarks on the device. Do not use
cross-device or named student tracking.

## Student working and marking

Use the [chapter review handoff](blueprints/CHAPTER_REVIEW_IPAD.md). Keep
the printed question beside a writing sheet in landscape. Offer an enlarged
layout and a stacked portrait view. Use a paper coordinate system for ink so
zoom and rotation leave work intact. Preserve each submitted original and
its separate correction layer, keyed by form, source, stable ID and attempt.

Hide the solution until a student submits actual work. Use the verified
key and printed marks for MC. Show the matching original scheme for written
answers. For Notes, label the independently written method, accuracy and
other checkpoints as suggested practice marks. Record checked criteria or a
manual total once. Distinguish zero from not yet marked, reject invalid scores
and count the latest attempt only. Teacher projection hides student work and
does not write a score. Test with the procedures in
[the local acceptance report](audits/STUDENT_CHAPTER_REVIEW.md).

Verify the heading governs the selected question on the original page, including any continuation from the previous page. Classwork, checkpoints, summaries, practice and unlabelled activities are excluded. A numbered question alone does not establish eligibility. Retain the printed reference; a genuine unnumbered heading may stand alone. If the heading and question split across pages, align both crops to the original column on a single scale, with all diagrams and dimensions intact. Check the result at phone and desktop widths.

## Filtering and question navigation

- Start with the filter panel collapsed at each viewport size. Show the number
  of active filters on its control and show the total number of matching
  records once, in the question-position control. Apply a change or Clear
  Filters immediately.
- Build filter choices from the available records for that chapter, Review
  tab and relevant selections. Use verified difficulty labels when supplied
  and offer Unclassified for records without a verified label.
- Preserve the selected record by stable ID when it still matches. Otherwise,
  display the first result. Show a clear empty state when the list is empty and
  retain access to clearing the filters.
- Use Previous, a current-position disclosure and Next. Search the current
  results by displayed question identifier, source or title, as applicable.
  Keep the list within the page and jump directly to the chosen record. Search within the
  jump list leaves the Review filters and their result total intact.
- Let teachers collapse the controls and hide management during projection
  while keeping the current record, filters and work in place. Apply the
  existing solution reveal rules for the active teacher or student mode.

## Question-first presentation

Use the shared presentation across all chapters for Notes Examples and Past Paper
Questions. Show the compact question toolbar, a single
source line with the bookmark where applicable, the original question crop
or question text, the answer area, and the solution or marking scheme in that
order. Use the original ordered images when available and keep full-size
viewing accessible. A text-only record displays the question text.

- Format historical sources with verified identifiers in the order year,
  assessment, question number and marks. Display shared identifiers once
  in bilingual mode. For Notes, use the section and the source's actual
  example label. Omit unavailable identifiers instead of
  inventing them.
- Put year, assessment type, paper, question number, section, knowledge
  point, format, marks and the relevant concept link in the Question Info
  disclosure when available. Start it closed. Move secondary text or
  transcription there when the original crop already presents the question.
- Keep the underlying source data, marks, order, original crops, topic
  links, grading, bookmarks and progress. Simplify the presentation while
  preserving that data and the relevant student and teacher reveal rules.
- In teacher mode keep the source, original question, Previous and Next, and
  direct solution or marking-scheme reveal. Keep management controls out of
  the projection view while preserving the same active record and work.

## Public and local banks

The public website reads approved records from each grade's
`school-review/sN/bank.json` and matching `media/` folder. Run
`node scripts/build-file-review-banks.cjs` after authorised manifest
updates. Direct file navigation uses those exact records via
`bank.local.js`, validated against JSON in the test suite. Grades awaiting
release have empty public manifests. Keep originals, private source
identifiers, evidence and unreleased crops outside these files.

Run `python3 scripts/serve-school-review.py` for the private loopback
preview. Only images referenced by the selected manifests are accessible
through the media endpoint. Use the [question bank release rules](QUESTION_BANK_STANDARD.md#local-review-and-public-release).
Teacher controls manage reveal timing. Any static site visitor can download
published records and media.
