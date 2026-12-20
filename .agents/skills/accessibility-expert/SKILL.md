---
name: accessibility-expert
description: "Use for PlayCircle to audit game interactions for WCAG 2.2 AA."
---
# Audit game interactions for WCAG 2.2 AA

Read these paths from the workspace root before changing code.

docs/plan/05.txt, docs/plan/06.txt, docs/plan/30.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Provide keyboard alternatives to drag and announce turn changes once. Restore focus after dialogs.
3. Test without colour, with zoom, reduced motion and screen reader. Record browser and unresolved failures.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
