# School-based topical question bank

Use the same record structure for every form and chapter. Preserve one complete
question, including dependent parts. Tag subquestions by topic without copying the
question image. Keep source records, review crops and evidence in the ignored
`.school-bank/` directory. Treat Google Drive as read-only.

For student revision, use grade and chapter as the primary lookup. Retain
separate paper occurrences, including Quiz identifiers with a letter suffix.
Require the exact source year, paper variant, language, printed number, full
problem and corresponding mark scheme. Quarantine ambiguous MC keys,
contradictory units, clipped diagrams and inconsistent marks. An inspection
of file presence alone cannot establish mathematical correctness.

For S1–S3, admit only the designated Notes' printed **Example** or **Examples** prompts.
Record the original heading, its span, printed number if present, source page,
and solution provenance. A diagram already labelled with every answer is not
a question. Exclude *E.g.*, other activities and prompts missing essential
figures. Keep practice rubrics distinct from original assessment marks.
See the [student review standard](CHAPTER_REVIEW_STANDARD.md).

S4–S6 use completed school papers only. Map each question to its taught
chapter and retain the original form, sitting, version and section, including
numbering that restarts. Where a printed MC key has no defensible mark
allocation, record `sourceMarksUnknown: true` and `gradingUnit: "correct-item"`.
The single internal unit tracks right or wrong. Exclude it from both earned
and available exam marks. Sections and full forms preserve their own practice.

## Original sitting

The paper's original form must match the selected form and the record's
curriculum form for every assessment, including real historical mocks. Verify
the cover and matching marking scheme. Give new records an explicit
`paperForm` and matching `sN-` paper and question ID prefixes. Legacy junior
papers may use the verified grade in the paper ID. Reject missing or conflicting
grade evidence before admitting questions, copying media or counting progress.
Do not change a paper's grade to fit a topic. Keep excluded material and
unresolved pairs in the private archive. Never redirect a stored attempt to
another question.

## Identity and provenance

| Field | Purpose |
| --- | --- |
| `id`, `form`, `chapter`, `section` | Stable record identity and primary location |
| `topic`, `topicId`, `secondaryTopics` | Bilingual label, stable concept ID and optional section/topic tags with separately allocated marks |
| `paperForm`, `paperSection` | Original sitting grade, which must match the bank, and the part printed on the paper |
| `difficulty`, `difficultyEstimated` | Level 1–5 and whether it is an estimate. Keep the source of a measured percentage in the private audit |
| `academicYear`, `term`, `assessmentType`, `paperId`, `paperNumber`, `questionNumber`, `questionType`, `marks` | Assessment occurrence, original question label and marks |
| `question`, `images`, `solution`, `solutionImages` | Optional bilingual transcription and ordered original crops. Distinguish original from independently derived solutions |
| `sourceFileId`, `markingSchemeFileId`, source pages and crop coordinates | Link structured records to the private inventory and reproducible crop instructions |
| `acceptedAnswers`, `answerType`, `canonicalQuestionId` | Explicit grading contract and cross-paper reuse identity |
| Source, visual, math and curriculum verification, `release`, `frequencyVerified` | Separate review decisions from publication authorization |

## Local review and public release

The local endpoint accepts `release: "local-review"`, binds to loopback and
serves only the image crops listed in the local manifest. Full source files,
private Drive identifiers and links, and internal review records remain private.

Each grade uses `school-review/sN/bank.json` with N from 1 to 6. Include only verified
records approved by the school for public distribution, with
`release: "public-approved"` and `publicationScope: "public"`. Reference only
approved question and answer crops in the corresponding `media/` folder. Preserve
stable record IDs, approved source labels and any required original credit.
Full papers and source provenance stay in the local inventory.

Static assets can be retrieved directly. Classroom mode controls display and
reveal timing only. Any future restricted distribution needs server-side
authorization for both records and assets.

Exact-number grading is opt-in and uses rational equality for decimals,
integers and fractions. A required unit, specified written form, approximate
rounding or multi-field answer requires its own verified validator or self-marking.
Check MC against the matched scheme. When electronic grading is unavailable,
show the complete scheme after the student records an attempt. A teacher can
reveal it earlier during local demonstration. No automatic method marking.

Retain candidate records locally while source pairing, crop, independent
mathematics or scope is pending. Count verified records only. For assessment
distribution, verify that the assessment has taken place and secure permission
for the intended audience. Historical mock use also requires explicit
eligibility and a documented completed assessment.
