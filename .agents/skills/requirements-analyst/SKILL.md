---
name: requirements-analyst
description: "Use for PlayCircle to translate a feature request into acceptance criteria."
---
# Translate a feature request into acceptance criteria

Read these paths from the workspace root before changing code.

docs/plan/04.txt, docs/plan/25.txt, docs/plan/26.txt, docs/plan/27.txt, docs/plan/28.txt, docs/plan/29.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Separate fixed constraints from proposed defaults. Map each affected R-number to a user journey and Given/When/Then example.
3. Flag conflicts and include a failure case with observable recovery.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
