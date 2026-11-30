---
name: math-learning-hub-workflow
description: Coordinate Math Learning Hub S1–S6 lesson design, implementation, independent mathematics and real-browser reviews, or a Chapter Review quality audit.
---

Use the current Math Learning Hub workspace. Read its `AGENTS.md` and [development workflow](../../../docs/MULTI_AGENT_DEVELOPMENT_WORKFLOW.md). The workflow names the four project agents and defines the evidence and three-round limit. Give each role the same batch scope, starting revision, Notes coverage and acceptance criteria.

Assign the instructional designer to verify Notes and write the Blueprint. For every new or redesigned teaching interaction, have that subagent author and save a detailed engineer-facing prompt. The coordinator checks it against the feature contracts and teacher feedback, returns gaps for revision, and records the accepted version before runtime work. Give both reviewers the same prompt. Assign runtime changes to the implementation engineer. Start the two independent reviewers on the existing or candidate pages in separate browser targets. Reviewers send reproducible findings directly to the engineer and copy the coordinator. If the host has fewer slots, run design before implementation and preserve independent reviewers.

Record what the class sees at entry, what learners can change on the model, and exactly what each reveal adds. Keep figure, givens, answer and solution aligned. Independently test practice from visible givens and verify compact question-first Chapter Review. Record missing Notes, untested device conditions and unresolved findings. Keep restricted materials and their evidence in the local school bank. Deliver a review candidate and test report. For production use the separate teacher approval in `AGENTS.md`.
