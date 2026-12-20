---
name: implement-game
description: "Use for PlayCircle to integrate a new game across play modes."
---
# Integrate a new game across play modes

Read these paths from the workspace root before changing code.

docs/plan/08.txt, docs/plan/21.txt, docs/plan/31.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use game-engine-architect and the matching game skill. Build fixtures before UI. Connect offline then LAN and cloud adapters.
3. Verify deterministic replay, resumption, privacy and a fresh rematch in each supported mode.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
