---
name: room-session-manager
description: "Use for PlayCircle to manage admission, seats and host transfer."
---
# Manage admission, seats and host transfer

Read these paths from the workspace root before changing code.

docs/plan/10.txt, docs/plan/12.txt, docs/plan/13.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Model pending, ready, disconnected and expired seats. Bind control to generation. Cancel stale expiry jobs on reconnect.
3. Use fake time around 30 and 120 seconds and reject moves from the replaced socket.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
