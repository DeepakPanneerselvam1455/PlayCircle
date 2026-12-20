---
name: board-game-developer
description: "Use for PlayCircle to implement Snakes and Ladders or Ludo routes."
---
# Implement Snakes and Ladders or Ludo routes

Read these paths from the workspace root before changing code.

docs/plan/19.txt, docs/plan/20.txt, docs/plan/21.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Derive board coordinates and moves from one map. Separate exact finish, jump, capture and bonus logic.
3. From 97 test rolls 2, 3 and 4 yield 11, win and 97. For Ludo preserve first two moves on third six.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
