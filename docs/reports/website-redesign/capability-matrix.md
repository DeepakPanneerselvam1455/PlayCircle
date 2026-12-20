# PlayCircle Website Redesign — Capability Matrix

Single source of truth: [modes.ts](file:///c:/Users/Deepak/Desktop/PlayCircle/packages/core/src/modes.ts) (`GAME_MODES`).
Verified by [catalogue-bounds.test.ts](file:///c:/Users/Deepak/Desktop/PlayCircle/tests/integration/catalogue-bounds.test.ts).

| Game | ID | Availability | Modes | Verified Players | Computer Policy | Required Offline Assets | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Snakes and Ladders | `snakes-and-ladders` | Available | Offline, Online, LAN | **2–4** (fixed mismatch from prior 2–6 claim) | Auto-roll (speed selector, fair odds) | `index.html`, `manifest.webmanifest` | Unit + bounds + 4P Socket.IO test |
| Truth or Dare | `truth-or-dare` | Available | Offline, Online, LAN | **2–8 humans** | None (humans only) | `index.html`, `manifest.webmanifest` | Unit (240 unique prompts) + bounds + E2E |
| Ludo | `ludo` | Available | Offline, Online, LAN | **2–4** | Easy / Medium / Hard | `index.html`, `manifest.webmanifest` | Unit + bounds + E2E (1H+3C setup) |
| Prism Cards (Classic) | `cards-classic` | Available | Offline, Online, LAN | **2–6** | Easy / Medium / Hard (view-only) | `index.html`, `manifest.webmanifest` | Unit (108-card, isolation) + bounds |
| Prism Surge (Extreme) | `cards-extreme` | Available | Offline, Online, LAN | **2–6** | Easy / Medium / Hard (view-only) | `index.html`, `manifest.webmanifest` | Unit (160-card, elimination) + bounds |
| Chess | `chess` | Available | Offline, Online, LAN | **2** (fixed) | Pure-TS bounded minimax (no GPL Stockfish bundled) | `index.html`, `manifest.webmanifest` | Unit (Fool's Mate, 3-fold/5-fold, timeout) + bounds + E2E |
