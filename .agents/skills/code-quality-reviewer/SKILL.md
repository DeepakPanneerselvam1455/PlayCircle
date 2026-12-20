---
name: code-quality-reviewer
description: "Use for PlayCircle to review diffs for quality and regression risks."
---
# Review diffs for quality and regression risks

Read these paths from the workspace root before changing code.

docs/plan/08.txt, docs/plan/29.txt, docs/plan/34.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Trace changed data ownership and cleanup. Examine package boundaries, lockfile changes and missing tests.
3. Rank findings by impact with file location, reproduction and smallest corrective test.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
