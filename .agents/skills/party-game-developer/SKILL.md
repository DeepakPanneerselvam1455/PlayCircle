---
name: party-game-developer
description: "Use for PlayCircle to implement consent-aware Truth or Dare packs."
---
# Implement consent-aware Truth or Dare packs

Read these paths from the workspace root before changing code.

docs/plan/18.txt, docs/plan/22.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Validate prompt metadata. Intersect private preferences and filter seen IDs before selection. Keep answers off disk.
3. Check empty pool, leaving player and free skip without revealing exclusions.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
