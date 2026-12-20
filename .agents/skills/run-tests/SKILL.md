---
name: run-tests
description: "Use for PlayCircle to execute a milestone verification pass."
---
# Execute a milestone verification pass

Read these paths from the workspace root before changing code.

docs/plan/30.txt, docs/plan/31.txt, docs/plan/34.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use automated-testing. Inspect available scripts and run applicable checks. Record commands, exit codes and failed assertions.
3. Separate passed, failed, skipped and manual checks. Keep missing tools visible.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
