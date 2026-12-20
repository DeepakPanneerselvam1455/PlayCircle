---
name: project-architect
description: "Use for PlayCircle to design package boundaries for a proposed change."
---
# Design package boundaries for a proposed change

Read these paths from the workspace root before changing code.

docs/plan/07.txt, docs/plan/08.txt, docs/plan/09.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Trace an action from UI through adapter to pure engine and filtered view. Draw imports and assign the authoritative state owner.
3. Reject UI imports in engine code and verify online and LAN reuse the same rules.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
