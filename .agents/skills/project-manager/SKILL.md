---
name: project-manager
description: "Use for PlayCircle to plan milestone dependencies and track delivery."
---
# Plan milestone dependencies and track delivery

Read these paths from the workspace root before changing code.

docs/plan/04.txt, docs/plan/31.txt, docs/plan/35.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Identify the earliest unfinished exit check. Record owner, estimate, dependency and evidence in docs/progress.md.
3. Keep device trials pending until a build and observed result exist.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
