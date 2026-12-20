---
name: develop-feature
description: "Use for PlayCircle to deliver one scoped feature end to end."
---
# Deliver one scoped feature end to end

Read these paths from the workspace root before changing code.

docs/plan/04.txt, docs/plan/35.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use requirements-analyst to set acceptance checks. Implement one vertical slice through the affected packages and add regression tests.
3. Compare observed outcomes to each check and update milestone status.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
