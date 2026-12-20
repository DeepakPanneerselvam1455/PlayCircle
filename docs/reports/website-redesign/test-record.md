# PlayCircle Website Redesign — Test Record

- **Date:** 2026-12-20
- **Build:** `playcircle@1.0.0` (`dist/assets/index-DkuskQXT.js` `723.94 kB` / `219.91 kB` gzip, `precache 15 entries / 755.41 KiB`)
- **Environment:** Windows desktop, Node `v24.22.3`, Playwright Chromium `chromium-1260`

| ID | Check | Status | Observed Result | Evidence Path |
| --- | --- | --- | --- | --- |
| **NAV-01** | `/` landing actions without profile setup, `/home` PWA `start_url` (`id: '/'`), `/rooms?code=` deep link preservation | **PASS (Automated)** | Start playing → `/home`, `/rooms?code=x7km92` → `/rooms/join?code=x7km92` prefilled `X7KM92` | `tests/e2e/offline-shell.spec.ts`, `tests/e2e/responsive-a11y.spec.ts` |
| **UI-02** | 8 widths (`320–1920px`), axe-core WCAG 2.2 AA (Dark & Light), `ProfileDialog` Escape discard & focus return | **PASS (Automated)** | 0 overflow, 0 serious/critical WCAG violations across 9 routes after fixing `Computer` button accessible name mismatch | `docs/reports/website-redesign/screenshots/` |
| **STATE-03** | Guest profile edits, offline reload persistence, save-failure handling, Cancel-preserving Clear data | **PASS (Automated)** | Profile edits discarded on Escape, saved on submit, survived offline reload | `tests/e2e/offline-shell.spec.ts` |
| **ROOM-04** | Dedicated `/rooms`, `/rooms/create`, `/rooms/join`, `/rooms/lan` routes | **PASS (Automated)** | All routes render cleanly with 0 WCAG violations and deep link prefill | `tests/e2e/responsive-a11y.spec.ts` |
| **GAME-05** | Catalogue vs engine seat limits, 1H+3C Ludo, Chess fixed 2, Truth or Dare humans only | **PASS (Automated)** | 6/6 boundary tests pass; 1H+3C Ludo match launches cleanly | `tests/integration/catalogue-bounds.test.ts` |
| **BOT-06** | Hidden-hand fairness (swapped opponent hand gives identical decision) | **PASS (Automated)** | Passed in `@playcircle/bots` Vitest suite | `packages/bots/src/bots.test.ts` |
| **OFF-07** | Cache readiness check, missing asset detection, offline reload | **PASS (Automated)** / **PENDING (Physical Phone)** | 131ms cold / 59ms warm / 59ms offline / 0 external requests | `tests/e2e/offline-shell.spec.ts`, `tests/e2e/performance.spec.ts` |
| **LAN-08** | Two real phones on private Wi-Fi without internet | **PENDING (Physical Devices)** | Requires real phones + laptop Wi-Fi host | `docs/testing/Physical-Device-Checklist.md` |
| **PRIV-09** | Zero external AI requests, ₹0 fees, hidden-hand isolation | **PASS (Automated)** | 0 external network requests recorded | `tests/e2e/performance.spec.ts` |

## Screenshots Captured
All 8 PNGs saved under `docs/reports/website-redesign/screenshots/`:
- `landing-1366-dark.png`, `landing-1366-light.png`, `landing-390-dark.png`, `landing-390-light.png`
- `home-1366-dark.png`, `home-1366-light.png`, `home-390-dark.png`, `home-390-light.png`

## Pending / Not Claimed
- Physical Android phone airplane-mode install & relaunch (`OFF-07`)
- Multi-phone private Wi-Fi LAN trial (`LAN-08`)
- Manual TalkBack / VoiceOver screen-reader verification
- Stockfish WebAssembly chess engine (intentionally not bundled; pure-TS bounded minimax active to avoid GPL obligations and keep offline bundle small)
