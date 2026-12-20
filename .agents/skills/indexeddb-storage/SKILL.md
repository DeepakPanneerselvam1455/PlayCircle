---
name: indexeddb-storage
description: "Use for PlayCircle to implement Dexie stores and transactional recovery."
---
# Implement Dexie stores and transactional recovery

Read these paths from the workspace root before changing code.

docs/plan/11.txt, docs/plan/15.txt, docs/plan/29.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Validate snapshot and compare revisions inside the transaction before rotating saved copies. Preserve source on migration failure.
3. Simulate quota failure, corrupt current state and stale second tab. Never claim an uncommitted save.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
