# PlayCircle-Studio Integration Handoff Report

- **Date:** 2026-12-20
- **Scope:** Integration of the `PlayCircle-Studio/` 301-SVG artwork library, `motion/die.css` 3D tumbling cube, fair-dice verification & unrolled die fix across all six PlayCircle games.
- **Budget:** ₹0 upfront / ₹0 recurring. Browser-installable PWA only (no APK, desktop wrapper, paid API, external CDN, cloud AI, deployment, or push).

---

## 1. Per-Game Integration Summary

| Game | Renderer | Studio V2 Assets Integrated | Key Behavioural Fixes |
| --- | --- | --- | --- |
| **Prism Cards Classic** | [PrismCardsView.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/PrismCardsView.tsx) | `cardBackUrl` & `cardFaceUrl` (all 54 unique Classic faces from `playcircle-v2/cards/classic/`) | Real `240:336` vector indices, emerald lounge, underlined `6`/`9`. |
| **Prism Surge Extreme** | [PrismCardsView.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/PrismCardsView.tsx) | Dark foil faces & lightning back (all 68 unique Extreme faces from `playcircle-v2/cards/extreme/`) | Copper arena, distinct total penalty vs last draw value. |
| **Ludo** | [LudoBoard.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/LudoBoard.tsx) | `ludoBoardUrl(skin)` (`playcircle` / `heritage`), numbered `ludoPawnUrl(color, tokenIndex, skin)` at `((col+1)*60, (row+1)*60)` in `960`-unit coords | Removed fabricated `?? 5` die default (now explicit unrolled `null`). Aligned seat-card badge colours with the active skin (`playcircle`: violet/sky/emerald/amber; `heritage`: red/green/yellow/blue). |
| **Chess** | [ChessBoardView.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/ChessBoardView.tsx) | All 12 `chessPieceUrl(piece)` Staunton SVGs + 4 board themes (`tournament`, `walnut`, `ocean`, `midnight`) | Replaced Unicode glyphs with crisp SVGs, preserved clocks & legal moves. |
| **Snakes and Ladders** | [SnakesBoard.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/SnakesBoard.tsx) | `snakesBoardUrl()` (`1000×1000`) + 6 `snakesTokenUrl(idx)` tokens at `(100*col+52, 100*row+58)` | Removed fabricated `?? 5` die default (now explicit unrolled `null`). |
| **Truth or Dare** | [TruthOrDareView.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/games/TruthOrDareView.tsx) | `partyTableUrl()`, `partyBottleUrl()`, `partyCardUrl('truth'\|'dare')`, `partyBadgeUrl()`, `partySeatUrl()` | Fixed bottle SVG orientation offset (`targetAngleDeg = (activeIdx / total) * 360` instead of `- 90`) so the cork/neck points straight at the active player (verified on desktop & mobile). |

---

## 2. Asset Inventory & Validation

- **Canonical runtime namespace:** `apps/web/public/assets/playcircle-v2/` (copied verbatim from `PlayCircle-Studio/`; `PlayCircle-Studio/` originals remain untouched).
- **Excluded from runtime bundle:** `Preview.html`, `README.md`, and standalone `motion/` JS demo.
- **Typed lookup:** [studio-assets.ts](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/services/studio-assets.ts) resolves every path relative to `import.meta.env.BASE_URL` for both root and LAN hosting.
- **Validated count:** **301 SVGs** checked by [studio-assets.test.ts](file:///c:/Users/Deepak/Desktop/PlayCircle/tests/integration/studio-assets.test.ts) — all parse with `<svg` / `</svg>`, 54 unique Classic faces, 68 unique Extreme faces, and 6 die faces (`dice/1.svg`–`dice/6.svg`).
- **Motion:** [die.css](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/styles/die.css) ported from `PlayCircle-Studio/motion/die.css`; [DieFace.tsx](file:///c:/Users/Deepak/Desktop/PlayCircle/apps/web/src/components/match/DieFace.tsx) gates the `790ms` 3D tumble on unique `rollEventKey` (`${matchId}-v${version}`) and respects OS & app `reducedMotion`.

---

## 3. Fair Dice Investigation & Evidence

- **Finding:** No six-suppression bug exists in `LudoEngine`. Both `PlayOfflinePage.tsx` and `apps/server/src/match-host.ts` now call `rollFairDie()` (1-byte Web Crypto rejection sampler rejecting `252..255`, yielding exactly `42` accepted byte values per face).
- **UI defect fixed:** Previously `LudoBoard.tsx` and `SnakesBoard.tsx` rendered `pendingRoll ?? lastMove?.roll ?? 5` and `lastMove?.roll ?? 5`, fabricating a fake face `5` before the first roll. Both now pass `null` when unrolled.
- **Diagnostic 60,000-roll distribution (separate from deterministic CI gates):** `FAIR_DICE_60K [9933, 9906, 9886, 10188, 10020, 10067]` (~10,000 per face expected).

---

## 4. Changed Files (This Integration & Polish)

- `apps/web/public/assets/playcircle-v2/**` (301 SVGs + `manifest.json`)
- `apps/web/src/services/studio-assets.ts`
- `apps/web/src/styles/die.css` & `apps/web/src/index.css`
- `apps/web/src/components/match/DieFace.tsx`
- `apps/web/src/games/PrismCardsView.tsx`
- `apps/web/src/games/LudoBoard.tsx` (updated skin-aware seat card colours + removed unused `CELL`/`BOARD_PX` and redundant `Boolean()`)
- `apps/web/src/games/ChessBoardView.tsx`
- `apps/web/src/games/SnakesBoard.tsx`
- `apps/web/src/games/TruthOrDareView.tsx` (fixed bottle neck rotation offset)
- `apps/web/src/pages/PlayOfflinePage.tsx`
- `apps/server/src/match-host.ts`
- `tests/integration/studio-assets.test.ts`

---

## 5. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Full typecheck | `pnpm typecheck` | **PASS** — 0 errors across all 13 packages |
| Unit + Integration tests | `pnpm test` | **PASS** — 15/15 files, **55/55 tests** (`7.44s`), incl. `studio-assets.test.ts` & `FAIR_DICE_60K` |
| Production web build | `pnpm --filter @playcircle/web build` | **PASS** — `precache 384 entries (2230.10 KiB)`, `dist/assets/index-KjQD-3gZ.js` `757.32 kB` (`229.27 kB` gzip) |
| Chromium E2E + screenshots + a11y + perf | `node scripts/run-e2e.mjs --project=chromium` | **PASS (8/8)** (`36.6s`, exit code `0`, `75ms` cold / `50ms` warm / `40ms` offline / `0` external requests, `0` serious/critical axe-core WCAG 2.2 AA violations) |
| Repo-wide lint | `pnpm lint` | **99 pre-existing errors, 3 warnings** (across earlier V0.2–V1.0 server/core/engine/test files and `coverage/` output; 0 errors in edited `LudoBoard.tsx` & `TruthOrDareView.tsx`) |

### Visual Captures

- Desktop (`1440×900`): `docs/reports/gameplay-redesign/screenshots/01-classic-cards-1440x900.png` through `06-truth-or-dare-1440x900.png`
- Mobile (`390×844`): `docs/reports/gameplay-redesign/screenshots/01-classic-cards-390x844.png` through `06-truth-or-dare-390x844.png`

---

## 6. Pending Physical-Device Checks

1. Physical Android phone install & airplane-mode relaunch ([Physical-Device-Checklist.md](file:///c:/Users/Deepak/Desktop/PlayCircle/docs/testing/Physical-Device-Checklist.md)).
2. Multi-phone trusted private Wi-Fi LAN match (`pnpm lan` / `scripts\Start-PlayCircle.bat`).
3. Manual TalkBack / VoiceOver screen-reader walkthrough.
4. Real-device 60 fps / modest-phone 30 fps frame-time profiling over repeated rematches.

---

## 7. Safe Rollback Instructions

- All older starter assets remain intact under `apps/web/public/assets/`.
- `PlayCircle-Studio/` originals are untouched.
- To roll back without losing user saved games, revert the Studio V2 component imports to the starter assets under `apps/web/public/assets/`, rebuild `@playcircle/web`, and keep IndexedDB schema untouched.
