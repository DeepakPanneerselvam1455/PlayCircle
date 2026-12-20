---
name: react-typescript-developer
description: "Use for PlayCircle to build typed React views and controls."
---
# Build typed React views and controls

Read these paths from the workspace root before changing code.

docs/plan/05.txt, docs/plan/07.txt, docs/plan/08.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Define discriminated view props and typed intent callbacks. Subscribe once with cleanup. Keep moves outside components.
3. Mount twice in StrictMode and verify one tap emits one intent.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
