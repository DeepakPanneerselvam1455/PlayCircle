---
name: monorepo-architect
description: "Use for PlayCircle to configure pnpm packages and TypeScript builds."
---
# Configure pnpm packages and TypeScript builds

Read these paths from the workspace root before changing code.

docs/plan/07.txt, docs/plan/08.txt, docs/plan/32.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Inspect existing manifests. Define workspace globs, explicit exports and workspace dependencies. Order builds by dependency.
3. Test a clean frozen install after generating the lockfile and compile consumers without path hacks.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
