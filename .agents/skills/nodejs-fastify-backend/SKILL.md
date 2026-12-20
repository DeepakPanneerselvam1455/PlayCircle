---
name: nodejs-fastify-backend
description: "Use for PlayCircle to build Fastify hosts and health routes."
---
# Build Fastify hosts and health routes

Read these paths from the workspace root before changing code.

docs/plan/07.txt, docs/plan/12.txt, docs/plan/32.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Separate app factory from listener. Mount compiled assets and Socket.IO on one server. Scope SPA fallback to navigation.
3. Test health, deep links, missing assets and graceful close with no leftover timers.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
