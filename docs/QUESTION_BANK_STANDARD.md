# School-based topical question bank

Use the same record structure for every form and chapter. Preserve one complete
question, including dependent parts. Tag subquestions by topic without copying the
question image. Keep source records, review crops and evidence in the ignored
`.school-bank/` directory. Treat Google Drive as read-only.

## Identity and provenance

| Field | Purpose |
| --- | --- |
| `id`, `form`, `chapter`, `section` | Stable record identity and primary location |
| `topic`, `topicId`, `secondaryTopics` | Bilingual label, stable concept ID and optional section/topic tags with separately allocated marks |
| `academicYear`, `term`, `assessmentType`, `paperId`, `paperNumber`, `questionNumber`, `questionType`, `marks` | Assessment occurrence, original question label and marks |
| `question`, `images`, `solution`, `solutionImages` | Optional bilingual transcription and ordered original crops. Distinguish original from independently derived solutions |
| `sourceFileId`, `markingSchemeFileId`, source pages and crop coordinates | Link structured records to the private inventory and reproducible crop instructions |
| `acceptedAnswers`, `answerType`, `canonicalQuestionId` | Explicit grading contract and cross-paper reuse identity |
| Source, visual, math and curriculum verification, `release`, `frequencyVerified` | Separate review decisions from publication authorization |

## Local review and public release

The local endpoint accepts `release: "local-review"`, binds to loopback and
serves only the image crops listed in the local manifest. Full source files,
private Drive identifiers and links, and internal review records remain private.

The public S1 manifest is `school-review/s1/bank.json`. Include only verified
records approved by the school for public distribution, with
`release: "public-approved"` and `publicationScope: "public"`. Reference only
approved question and answer crops in `school-review/s1/media/`. Preserve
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
