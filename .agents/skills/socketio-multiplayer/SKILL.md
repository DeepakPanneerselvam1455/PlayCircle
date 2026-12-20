---
name: socketio-multiplayer
description: "Use for PlayCircle to implement ordered match commands and retry handling."
---
# Implement ordered match commands and retry handling

Read these paths from the workspace root before changing code.

docs/plan/09.txt, docs/plan/13.txt, docs/plan/14.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Serialize by room. Validate controller and sequence before applying actions. Cache 64 accepted replies per seat and retain high-water mark.
3. Replay action 1 after 65 commits. Expect SYNC_REQUIRED and unchanged state.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
