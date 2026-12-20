---
name: security-engineer
description: "Use for PlayCircle to review session authorization and privacy boundaries."
---
# Review session authorization and privacy boundaries

Read these paths from the workspace root before changing code.

docs/plan/10.txt, docs/plan/12.txt, docs/plan/28.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Trace cookie issuance, controller rotation, expiry and origin checks. Isolate LAN credentials. Redact sensitive logs.
3. Use synthetic sessions to confirm revocation and verify unauthorized views contain no hidden cards.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
