# PlayCircle — Decision Log

| Date | ID | Decision | Rationale / Consequence |
| --- | --- | --- | --- |
| 2026-12-20 | D01 | System font stack for V0.1–V1.0 | Zero external font requests, ₹0 licence cost, immediate offline readiness. |
| 2026-12-20 | D02 | Workbox `registerType: 'prompt'` + `skipWaiting: false` | Prevents forced mid-match reloads when new builds are cached. |
| 2026-12-20 | D03 | Node E2E runner `scripts/run-e2e.mjs` | Guarantees clean Vite preview shutdown on Windows with exact exit codes. |
| 2026-12-20 | D04 | `--pc-accent-bg: #7c3aed` for filled controls | Achieves ~5.70:1 WCAG 2.2 AA contrast with `#ffffff` while preserving violet brand identity. |
| 2026-12-20 | D05 | Original card mode names: **Prism Cards** (Classic) & **Prism Surge** (Extreme) | Avoids reproducing any commercial card game branding, artwork, or wording. |
| 2026-12-20 | D06 | Pure-TS bounded minimax Chess bot (no GPL Stockfish bundled) | Zero GPL source-distribution liability in V1.0 while keeping optional Web Worker support cleanly isolated and ₹0. |
| 2026-12-20 | D07 | Single shared `@playcircle/multiplayer` room service reused by Online and LAN servers | Guarantees identical authority, idempotency, host-transfer, and privacy rules across both network modes. |
