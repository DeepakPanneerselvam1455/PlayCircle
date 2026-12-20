---
name: protocol-validation
description: "Use for PlayCircle to define Zod event schemas and typed acknowledgements."
---
# Define Zod event schemas and typed acknowledgements

Read these paths from the workspace root before changing code.

docs/plan/11.txt, docs/plan/13.txt, docs/plan/14.txt, docs/plan/24.txt

## Procedure

1. Locate the affected package and existing tests. Identify the requested milestone and supported play modes.
2. Include requestId and protocolVersion even in the abbreviated roll example. Reject unknown fields. Distinguish roomVersion and match version.
3. Parse positive fixtures and reject wrong roles, client die values and oversized events before mutation.

## Handoff

Report affected files, observed results and unfinished checks. If a required package is absent, identify the prerequisite and avoid claiming a successful test.
