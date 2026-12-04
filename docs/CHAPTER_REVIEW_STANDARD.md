# Chapter Review

The Review is a chapter-level destination. Section labs continue to provide
concept exploration and their own short independent practice.

- **Key Examples:** questions explicitly headed *Example* or *E.g.* in the original school Notes,
  original crops where applicable, reversible reveal and links to a section
  lab and matching papers when available.
- **Frequently Tested Topics:** counts of verified paper occurrences, distinct
  papers by assessment type, format, checked marks, linked sources and local
  completion state. A zero in a partially audited chapter describes the
  available data only.
- **Past Paper Questions:** filters for section, topic, year, assessment, format,
  bonus, completion, mistakes and bookmarks. Original crops can be opened at
  full size. Keep the original numbering, options and marks. Reveal the matched
  marking scheme after a recorded attempt or on teacher command.
- **Chapter Mock Test:** a finite original mixed set with review after
  submission, plus existing individual generated practice. A historical
  mock option is available only when the loaded bank includes enough
  distinct explicitly eligible historical questions. Report question-level
  correctness or self-marking. Use verified scope and distribution data before
  claiming a mock matches a school assessment blueprint.

Use the shared Lab design tokens, typography and language preference. Preserve
the active tab, filters, question, reveal and draft state through language
changes. Store answer status and bookmarks on the device. Do not use
cross-device or named student tracking.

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

Use the shared presentation across all chapters for Key Examples, Past Paper
Questions, and Chapter Mock Test. Show the compact question toolbar, a single
source line with the bookmark where applicable, the original question crop
or question text, the answer area, and the solution or marking scheme in that
order. Use the original ordered images when available and keep full-size
viewing accessible. A text-only record displays the question text.

- Format historical sources with verified identifiers in the order year,
  assessment, question number and marks. Display shared identifiers once
  in bilingual mode. For Notes, use the section and the source's actual
  example label. Omit unavailable identifiers instead of
  inventing them. Identify original mock questions as original.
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

The public website loads the school-approved selection of Notes and historical
question records from `school-review/s1/bank.json`. Approved original question
and solution crops are served under `school-review/s1/media/`. The school keeps
full papers, exact Drive source links and identifiers, and private audit
materials in its local inventory. See the [question bank standard](QUESTION_BANK_STANDARD.md#local-review-and-public-release)
for the release criteria.

The local preview service supports additional teacher-reviewed records for
inspection in the private workspace. Closing the local bank clears its
in-memory preview and keeps recorded local progress. The production website
uses static files. Classroom mode offers one-click reveal for display and
does not restrict access to published content.

New review pages can opt into automatic private-bank loading on loopback with
`data-school-bank="local-preview"`. Such pages use the same compact controls,
original image layout and progress keys. Generated chapter mocks remain
independently available when the school bank is closed. The local endpoint
serves only images referenced by reviewed manifests.
