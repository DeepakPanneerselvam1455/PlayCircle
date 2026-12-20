---
name: fix-bug
description: "Use for PlayCircle to resolve a reported defect and verify the fix."
---
# Resolve a reported defect and verify the fix

Read these paths from the workspace root before changing code.

docs/plan/24.txt, docs/plan/31.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use bug-fixing-debugger to reproduce. Add a regression fixture, apply a scoped correction and run affected suites.
3. Document before and after behaviour and any device checks outstanding.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
