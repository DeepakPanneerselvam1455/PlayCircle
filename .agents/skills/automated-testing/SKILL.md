---
name: automated-testing
description: "Use for PlayCircle to write Vitest and Playwright regression suites."
---
# Write Vitest and Playwright regression suites

Read these paths from the workspace root before changing code.

docs/plan/30.txt, docs/plan/31.txt, docs/plan/34.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Separate deterministic engine fixtures from adapter tests. Use four isolated browser contexts and compare public state after reconnect.
3. Drop one acknowledgement and retry. Assert exactly one transition and no private leakage.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
