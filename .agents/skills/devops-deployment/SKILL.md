---
name: devops-deployment
description: "Use for PlayCircle to prepare CI, release checks and rollback."
---
# Prepare CI, release checks and rollback

Read these paths from the workspace root before changing code.

docs/plan/03.txt, docs/plan/32.txt, docs/plan/34.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Read actual scripts. Run frozen install, lint, typecheck, tests, build and E2E. Check free quotas and drain active rooms before planned release.
3. Verify health and cached-client compatibility on staging and document the previous working revision.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
