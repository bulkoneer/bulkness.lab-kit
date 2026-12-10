---
name: session-retro
description: Close a working session — reconstruct what actually happened, review the procedures that were really applied, and report what changed, what was verified, and what stays open. Use when the person asks for a retrospective or ends the session.
---

# Session retrospective

**Input:** the conversation of the session, the project's current files, and the version-control state. **Scope:** the closeout of this session. The retrospective does not perform the work it reviews.

Run this when the person asks what the session achieved, asks for a retrospective, or ends the session. Do not run it to produce a status report in the middle of ongoing work: status is a different question and needs a different answer.

## 1. Reconstruct the factual outcome

Read artefacts before drawing conclusions:

- the work the person actually asked for, as it was stated;
- the current state of the files that the session touched, including files that never entered version control;
- the version-control state: what is committed, what is staged, what is untracked.

Do not reconstruct the outcome from memory of the conversation. If a decision cannot be recovered from an artefact, it is missing, and a missing decision is reported as an open question rather than restated as an assumption.

## 2. Separate the three outcome classes

- **Finished** — the work was carried out and its result exists.
- **Accepted** — the person explicitly approved the result. Doing the work is not acceptance.
- **Unfinished** — the work is partial, blocked, or unverified. Give each unfinished item its reason and its next step.

Do not fold unfinished work into the summary to make the session look complete.

## 3. Review the skills actually applied

List only the procedures genuinely run in this session: source, the step where it was used, and the friction observed. Reading another procedure as reference material is not applying it.

For each observed friction, establish the cause from artefacts before proposing a change:

- a wrong, missing, or contradictory instruction, a dangerous order, a broken route to a resource, or a defective helper justifies an edit;
- an instruction that was simply not followed does not justify repeating the prohibition;
- a one-off external failure with no observed workaround is not a defect.

When a change is justified, change the earlier check, order, route, signal, or fallback that would have prevented the failure. An appended warning is not prevention. If the cause is unknown, keep the question open instead of inventing a cause.

## 4. Keep claims tied to artefacts

Each conclusion names the artefact it rests on and the conditions under which it was observed: revision, version, or scope. A conclusion drawn from reading an instruction only is an inference about the instruction, not about behaviour, and is labelled as such. A passing check proves the checked property only.

Before writing anything — including temporary or ignored files — remove secrets, personal paths, private hostnames, and identifiers the project does not publish.

## 5. Project checkpoints

If the project provides a repository structure check, run it as part of the closeout and read its findings: separate new violations from worsened and from reduced recorded debt, treat new violations as findings of this session, and record a check that could not run as unperformed with its reason. An unavailable check does not stop the retrospective.

If the project provides no such check, this step does not apply and the report says so.

## 6. Closeout report and result

The result of this skill is the closeout report, delivered as the answer to the person. It states:

- what changed and where;
- which checks were performed and which could not run, with reasons;
- what remains open, with the reason and the next step for each item;
- which proposed changes were not made and why.

The retrospective writes no new journal, copies no transcript, and grants no version-control or publication rights: commit, push, tag, release, and publish need a separate instruction. Findings go to the carriers the project already has.

## Not this skill

Performing the reviewed work, committing, publishing, and judging whether the session was productive.
