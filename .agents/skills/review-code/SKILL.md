---
name: review-code
description: "Use for PlayCircle to run a release-oriented code review."
---
# Run a release-oriented code review

Read these paths from the workspace root before changing code.

docs/plan/28.txt, docs/plan/29.txt, docs/plan/34.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use code-quality-reviewer and security-engineer. Inspect the actual diff, then run relevant checks without editing production files.
3. List blockers first with evidence and distinguish untested concerns.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
