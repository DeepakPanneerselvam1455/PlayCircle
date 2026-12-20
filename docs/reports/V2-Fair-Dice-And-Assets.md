# PlayCircle Gameplay Redesign V2 — Fair Dice Investigation & Asset Integration

- **Date:** 2026-12-20
- **Author:** Deepak P
- **Budget:** Strictly ₹0

---

## 1. Fair Dice & Ludo Regression Investigation

- **Reported issue:** Whether rolling `6` disappears after the first `6` until a token finishes.
- **Code audit (`packages/game-ludo/src/engine.ts` & `packages/core/src/random.ts`):**
  - **No six-suppression defect existed** in `LudoEngine` (`nextSixes = roll === 6 ? state.consecutiveSixes + 1 : 0`; third consecutive `6` cancels only that third roll while preserving prior two moves).
  - `createSecureRandomSource()` already used `globalThis.crypto.getRandomValues` with unbiased rejection sampling.
- **V2 hardening added (`packages/core/src/random.ts`):**
  - Exported pure `rollDieFromByte(byte: number): number | null` rejecting `252..255` and returning `1 + (byte % 6)` (exact `42` accepted bytes per face).
  - Exported `rollFairDie()` using single-byte Web Crypto rejection sampling.
- **Automated regression evidence (`packages/game-ludo/src/fair-dice.test.ts`):**
  - Exhaustive `0..255` byte-mapping check: **4 rejected (`252..255`), `[42, 42, 42, 42, 42, 42]`**.
  - Sequence `6, 2, 6` before any pawn finishes: **PASS** (second `6` accepted normally with `finishOrder.length === 0`).
  - Sequence `6, 6, 6`: **PASS** (verified in `engine.test.ts`).
  - **60,000-roll diagnostic distribution:**
    ```
    FAIR_DICE_60K [10172, 10059, 9936, 9885, 9953, 9995]
    ```
    Every face falls tightly around the expected `10,000` (`16.48% – 16.95%`).

---

## 2. Companion Vector Asset Integration (`PlayCircle-Assets`)

- Installed **62 original self-hosted SVG assets** into `apps/web/public/assets/`:
  - `cards/faces/`: 52 faces (`crimson`, `cobalt`, `jade`, `gold` × `0–9`, `skip`, `reverse`, `draw-two`)
  - `cards/backs/`: `classic.svg`, `extreme.svg`
  - `icons/`: `draw-two.svg`, `prism.svg`, `reverse.svg`, `skip.svg`
  - `ludo/pawns/`: `cobalt.svg`, `crimson.svg`, `gold.svg`, `jade.svg`
  - `manifest.json` + `README.md`
- **No concept mockup PNGs were copied into `public/` or the PWA precache.**
- Workbox production build now precaches **`78 entries (876.15 KiB)`** cleanly offline with `0` external network requests.
- `PrismCardsView.tsx` now renders the real companion SVG card backs & Classic card faces directly, with original inline vector fallback for wild/extreme action cards (`PRISM`, `PRISM_DRAW_4`, `PURGE_COLOR`, `ROULETTE`, `HOLD_ALL`, `DRAW_4/6/10`, `FLIP_DRAW_4`).

---

## 3. Verification Summary

- `pnpm test`: **PASS** — 14 test files, **53/53 tests** (`7.84s`).
- `pnpm --filter @playcircle/web build`: **PASS** (`78 entries / 876.15 KiB` precache, `230.75 kB` gzipped JS).
- `node scripts/run-e2e.mjs --project=chromium`: **PASS (8/8)** (`30.3s`, exit code `0`, `101ms` cold / `51ms` warm / `46ms` offline / `0` external requests, `0` serious/critical axe-core WCAG 2.2 AA violations).

## 4. Remaining Manual Checks
- Four-phone physical LAN/online trial & Android airplane-mode relaunch remain pending real devices.
