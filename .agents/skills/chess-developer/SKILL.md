---
name: chess-developer
description: "Use for PlayCircle to implement chess clocks, history and legal moves."
---
# Implement chess clocks, history and legal moves

Read these paths from the workspace root before changing code.

docs/plan/14.txt, docs/plan/20.txt, docs/plan/21.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Verify library semantics against selected draw rules. Persist history and promotion choice. Stamp receipt before room queue.
3. Test deadline minus one, equality and plus one. Check castling rights and repetition after restore.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
