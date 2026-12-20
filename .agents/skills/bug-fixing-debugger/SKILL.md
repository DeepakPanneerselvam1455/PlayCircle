---
name: bug-fixing-debugger
description: "Use for PlayCircle to diagnose a reproducible PlayCircle failure."
---
# Diagnose a reproducible PlayCircle failure

Read these paths from the workspace root before changing code.

docs/plan/24.txt, docs/plan/31.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Capture sanitized build, mode and event order. Reproduce with a minimal failing test. Trace the first divergent state and patch its owner.
3. Run the regression and adjacent mode tests. Report residual uncertainty.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
