---
name: performance-engineer
description: "Use for PlayCircle to measure latency, capacity and retained memory."
---
# Measure latency, capacity and retained memory

Read these paths from the workspace root before changing code.

docs/plan/26.txt, docs/plan/30.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Record device and build. Collect at least 100 timings per mode. Separate cold wake. Run controlled local load in planned stages.
3. Report p95, errors and memory after ten rematches with raw sample counts.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
