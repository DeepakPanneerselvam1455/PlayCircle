---
name: state-management
description: "Use for PlayCircle to synchronize Zustand stores with server revisions."
---
# Synchronize Zustand stores with server revisions

Read these paths from the workspace root before changing code.

docs/plan/09.txt, docs/plan/14.txt, docs/plan/21.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Separate transient animation from committed state. Key snapshots by match and revision. Clear private data on seat change.
3. Replay reordered events and start a rematch at version zero without retaining old hands.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
