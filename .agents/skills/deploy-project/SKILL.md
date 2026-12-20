---
name: deploy-project
description: "Use for PlayCircle to rehearse or execute an authorized free release."
---
# Rehearse or execute an authorized free release

Read these paths from the workspace root before changing code.

docs/plan/03.txt, docs/plan/32.txt, docs/plan/33.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Use devops-deployment. Default to local rehearsal. Confirm deployment target and authorization before publishing. Stop if payment is required.
3. Record revision, health, rollback route and outstanding real-device checks.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
