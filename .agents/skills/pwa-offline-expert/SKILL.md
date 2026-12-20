---
name: pwa-offline-expert
description: "Use for PlayCircle to configure Workbox caching and offline updates."
---
# Configure Workbox caching and offline updates

Read these paths from the workspace root before changing code.

docs/plan/03.txt, docs/plan/06.txt, docs/plan/15.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Precache required local assets. Exclude sockets, session traffic and private views. Verify cache before displaying Offline Ready.
3. Close and relaunch offline. Simulate missing assets and defer upgrades until match completion.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
