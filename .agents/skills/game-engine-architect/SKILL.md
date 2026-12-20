---
name: game-engine-architect
description: "Use for PlayCircle to implement deterministic game transitions."
---
# Implement deterministic game transitions

Read these paths from the workspace root before changing code.

docs/plan/08.txt, docs/plan/14.txt, docs/plan/21.txt, docs/plan/23.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Define state, intent, resolved random outcome and seat projection. Keep clock and entropy in adapters. Validate before committing one revision.
3. Replay fixtures twice and compare all states. Illegal moves must leave state unchanged.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
