# PlayCircle · Antigravity workspace kit

Extract the ZIP and open the inner PlayCircle folder containing START.md and .agents. For an existing repository merge these files at its root after reviewing name conflicts. Keep the dot folder. On Windows use Get-ChildItem -Force to check it.

Paste START.md into Antigravity to begin. For a discovery check first ask “List the PlayCircle workspace skills you can see and summarize initialize-project without editing files.” If unavailable, reopen the correct root and explicitly ask it to read .agents/skills/initialize-project/SKILL.md and .agents/rules/*.md.

These are original project instructions. No app, dependencies or third-party skill executables are bundled. The original Word plan is in docs. Numbered plain-text extracts preserve paragraph content for agents. Refresh extracts if the plan changes. Keep private planning material out of public repositories.

## Suggested sequence

Start with initialize-project. Use develop-feature for rooms and implement-game for the first board. Run run-tests and review-code before each milestone. Use fix-bug for regressions and deploy-project for a local release rehearsal. Invoke by name in chat. Read individual skill files only as needed.

## Specialist skills

- `project-architect` — Design package boundaries for a proposed change
- `requirements-analyst` — Translate a feature request into acceptance criteria
- `project-manager` — Plan milestone dependencies and track delivery
- `monorepo-architect` — Configure pnpm packages and TypeScript builds
- `technical-documentation` — Write setup and troubleshooting guides
- `ui-ux-designer` — Design mobile game screens and interaction flows
- `react-typescript-developer` — Build typed React views and controls
- `tailwind-design-system` — Create reusable Tailwind tokens and components
- `state-management` — Synchronize Zustand stores with server revisions
- `animation-audio` — Animate confirmed moves and manage sound
- `accessibility-expert` — Audit game interactions for WCAG 2.2 AA
- `nodejs-fastify-backend` — Build Fastify hosts and health routes
- `socketio-multiplayer` — Implement ordered match commands and retry handling
- `room-session-manager` — Manage admission, seats and host transfer
- `protocol-validation` — Define Zod event schemas and typed acknowledgements
- `lan-networking` — Serve a laptop room on trusted private Wi-Fi
- `security-engineer` — Review session authorization and privacy boundaries
- `game-engine-architect` — Implement deterministic game transitions
- `board-game-developer` — Implement Snakes and Ladders or Ludo routes
- `card-game-developer` — Design original private-hand card presets
- `chess-developer` — Implement chess clocks, history and legal moves
- `party-game-developer` — Implement consent-aware Truth or Dare packs
- `game-bot-developer` — Build game-specific computer opponents
- `pwa-offline-expert` — Configure Workbox caching and offline updates
- `indexeddb-storage` — Implement Dexie stores and transactional recovery
- `automated-testing` — Write Vitest and Playwright regression suites
- `performance-engineer` — Measure latency, capacity and retained memory
- `code-quality-reviewer` — Review diffs for quality and regression risks
- `devops-deployment` — Prepare CI, release checks and rollback
- `bug-fixing-debugger` — Diagnose a reproducible PlayCircle failure

## Task skills

- `initialize-project` — Start V0.1 in an empty or existing workspace
- `develop-feature` — Deliver one scoped feature end to end
- `implement-game` — Integrate a new game across play modes
- `review-code` — Run a release-oriented code review
- `fix-bug` — Resolve a reported defect and verify the fix
- `run-tests` — Execute a milestone verification pass
- `deploy-project` — Rehearse or execute an authorized free release

## Format references

- https://antigravity.google/docs/skills
- https://antigravity.google/docs/rules
- https://antigravity.google/docs/migration/workflows-to-skills

The seven task skills replace legacy workflow files. Discovery depends on your installed version.
