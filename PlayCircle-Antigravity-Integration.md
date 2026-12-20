# PlayCircle | Antigravity master integration prompt

Use this as the implementation instruction in Antigravity with the existing PlayCircle repository open. The companion PlayCircle-Studio directory contains the SVGs, manifests and motion examples. Start at the next heading.

## Assignment

Act as the senior React and TypeScript engineer, game interaction designer and test owner for PlayCircle. Implement the artwork and motion integration in the existing six games. Investigate the reported Ludo six-roll problem, correct any demonstrated defect and add regression coverage. Deliver working game screens and test evidence. A design proposal, screenshots or an isolated playground alone will not satisfy this assignment.

Keep the application a browser-installable PWA with ₹0 setup and ₹0 recurring spending. Preserve guest use, same-device offline play, internet rooms and laptop-hosted Wi-Fi play. No APK, desktop wrapper, account requirement, paid API, external CDN, cloud AI or new hosting service. Use the installed workspace tooling. No deployment, publishing, pushing, destructive resets, paid upgrades or changes to a user's saved matches.

## 1. Inspect first and protect the current project

Open C:\Users\Deepak\Desktop\PlayCircle or the currently selected checkout of that same project. Read applicable project instructions, README, START.md, scripts and workspace configuration. Identify the existing edits, preserve them and scope edits to this integration. If a path differs, locate its current equivalent. Avoid unrelated refactoring.

Compare the repository's PlayCircle-Studio/manifest.json and files with the supplied studio kit. Prefer the matching local copy. If they differ, preserve both and reconcile the necessary assets deliberately. The older apps/web/public/assets tree may already serve existing UI. Inventory its consumers and do not overwrite it wholesale. Keep the studio originals unchanged.

Capture baseline desktop and phone views in an isolated test profile. Trace every game from apps/web/src/pages/PlayOfflinePage.tsx and RoomPage.tsx to the actual renderer. Check the service-worker build and pending updates. Never refresh a live player session or clear their browser data. Record pre-existing failures separately.

### Starting points to verify

- apps/web/src/components/match/MatchStage.tsx and DieFace.tsx for the common stage and current die.
- apps/web/src/games/PrismCardsView.tsx for Classic and Extreme, LudoBoard.tsx, ChessBoardView.tsx, SnakesBoard.tsx and TruthOrDareView.tsx for the other modes.
- apps/web/src/adapters/roomClient.ts, apps/server/src/match-host.ts and apps/lan-server/src/index.ts for the room flow. LAN currently creates the shared PlayCircle server.
- packages/core/src/random.ts, packages/bots/src/index.ts, packages/game-ludo/src/engine.ts, rules.ts and fair-dice.test.ts. Inspect the equivalent Snakes and Ladders paths, protocol validators, per-seat views, persistence and existing tests.
- apps/web/vite.config.ts and every offline readiness check. Inspect the built application as well as the development server.

## 2. Integrate the library once

Use a versioned local asset namespace such as apps/web/public/assets/playcircle-v2/. Keep a single canonical source and a reproducible copy or build step. Compile a typed lookup by variant, colour, symbol, piece type, seat and board theme. Generate paths relative to the correct Vite base, including LAN. Do not assume the working directory is the browser root.

Inventory all 301 SVGs in the supplied manifest. Account for every file as used in the default UI, available as an alternate theme, or reserved for a documented optional state. Use the supplied assets wherever the state exists. Do not force decorative assets onto unrelated screens. Report missing or unused files and reasons. Do not ship Preview.html, source documentation, duplicate card-instance archives or full mockup screenshots inside the application.

Validate case-sensitive URLs, duplicate IDs, missing files, XML parsing, dimensions, colours and fallback behaviour. Prefer external SVG images to isolate gradient identifiers. Namespace internal IDs when inlining. Render all stateful text and interactions through accessible application controls. Keep hidden game data out of markup, preload decisions, logs and alternative text. Use local asset versions for cache invalidation.

### Game mapping

- cards/classic and cards/extreme contain backs, tables, faces and deck.json. The respective 108 and 164 card IDs resolve to 54 and 68 unique faces. Validate against the current builder in packages/game-cards/src/deck.ts. Both variants reuse IDs. Resolve by variant plus colour and symbol, with variant plus ID only when the mapping is verified. Never infer the live shuffled order from the artwork catalog.
- cards/suits and cards/actions provide the suit marks and two contrast sets for HOLD, FLIP, DRAW_2, DRAW_4, HOLD_ALL, PURGE_COLOR, PRISM, PRISM_DRAW_4, FLIP_DRAW_4, DRAW_6, DRAW_10 and ROULETTE. Use the vector artwork for the central face, corner indices and rules legend. Use ui/ for relevant controls and special events.
- ludo/board.svg, heritage.svg, pawns/, numbered/ and coordinates.json are one coordinate system with two skin choices. chess/boards, pieces and markers are independent layers. snakes/board.svg is a composed alternative to tiles + routes + numbers. Render one approach at a time.
- party/ contains the table, bottle, wheels, seats, badges and Truth/Dare cards. dice/1.svg through dice/6.svg are the six confirmed faces. Reuse motion/die.css and port motion/playcircle-motion.js into typed, scoped application helpers. Do not import its global demo setup or its randomFace utility as a second gameplay RNG.

## 3. Shared gameplay stage

Preserve existing route and engine contracts. Keep one board component per mode shared by offline, LAN and online adapters. Replace site navigation during matches with a compact title, menu, audio, connection state and confirmed Leave. Provide optional fullscreen, safe-area insets and dynamic viewport sizing. Keep the lobby, profile and landing pages intact.

Make the board or table dominant, with consistent upper-left light, contact shadows, textured surfaces and distinct per-game palettes. Avoid emoji pieces, tiny glyphs and generic form panels. Design separately for portrait and landscape. Do not stretch a square board or rely on a forced rotation. Collapse secondary information before reducing playable controls. Provide visible keyboard focus, tap alternatives to drag, accessible names, reduced motion and a readable text view. Target WCAG 2.2 AA. Keep routine controls around 44 CSS pixels and offer a larger chooser for crowded cells.

Display all seats in stable turn order relative to the local player. Everyone sees the same confirmed public revision, but only the current controller sees their private hand. Seat names, counts, active indicator, temporary disconnection and human or bot status must come from authorized state. Hide the hand before pass-and-play handoff, on backgrounding and refresh. Require explicit reveal by the next local player. Reopening a tab must never disclose another hand.

## 4. Implement the six scenes

### Classic Cards

Use emerald felt, walnut and brass, navy orbital backs and ivory printed faces at their 240:336 ratio. Lay out draw and discard stacks with visible thickness, active colour and direction. Use a curved fan integrated into the near rail. Lift a selected card, preview it at readable size and support tap, keyboard and drag. Return invalid drops smoothly. Use a scrolling fan or expanded hand for 20+ cards. Preserve Last Card, Catch, colour decisions and current challenge policies. Render the colour chooser only when a choice is actually pending.

For two players seat the opponent opposite. For three or four use the shoulders and far centre. For five or six use a shallow arc or two staggered rows of compact count badges. Never fan out large hidden hands across the central piles. Animate only backs across opponents' seats. Deal in staggered batches, lift on selection and land played cards on the discard with a short paper sound.

### Prism Surge / Extreme Cards

Use claret felt, dark foil faces, lightning backs and copper trim. Share card interaction logic. Keep the total penalty, last draw value and target seat distinct. Example: after +2, +4 and +6 display Take 12 while allowing a legal +6 or higher response according to the engine. Preserve the current eligibility rules. Animate stacks, direction changes, purge, hand swap, rotation and elimination only after confirmation. Group large draws into a short batch while showing the exact count. Never reveal the identities of transferred cards to uninvolved players.

### Ludo

Use the true 15 by 15 board. In the 960-unit artwork, a cell centre is ((column + 1) × 60, (row + 1) × 60). Use scaled board-relative coordinates. Engine order is violet, sky, emerald, amber. Heritage order is red, green, yellow, blue. Change only the skin. Seat starts are 0, 13, 26, 39. Progress −1 uses the seat yard and tokenIndex. Progress 0–50 uses outer[(startIndex + progress) % 52]. Progress 51–56 uses lanesWithFinish[seat][progress − 51]. Use the configured safe indexes and all four token identities. Numbered art starts at 1.

Animate release, hop once per traversed cell including wraparound, settle with a contact shadow and return captured pieces to their correct yards. Highlight legal pieces after the die lands. Group occupants with offsets, a count and an accessible chooser. Keep exact finish, bonus rolls, blocked moves, third-six cancellation and existing presets intact. Use a die by the active seat on wide screens and a reachable dock below the portrait board.

### Chess

Use all 12 SVG pieces in place of Unicode. Provide tournament, walnut, ocean and midnight boards. Render moves from verified square coordinates, with a8 upper left for White. On flip, avoid inverted or duplicated baked labels. Use corrected board coordinate artwork or a label-free derivative and live labels. Match the current perspective for pointer and keyboard selection.

Give knights a visible parabolic jump over intervening pieces. Other moves use a short subtle lift and glide without confusing sliding rules. Move king and rook together during castling. Handle en passant, capture removal, check, promotion and last-move markers correctly. Keep legal dots, capture rings and clocks visible. Put move history in a drawer on phones. Preserve draw conditions, timeouts and resignation. Never pause a clock for an animation or modal.

### Snakes and Ladders

Use the 10 by 10 serpentine mapping, 100 unique labels, 10 snake and 10 ladder paths, six token designs and routes.json. Display position 0 off the board. Square 1 is bottom left. In the 1000-unit board the token anchor is (100 × column + 52, 100 × row + 58). Keep labels unobscured. Group shared positions without changing rules.

Hop once per forward step, then climb the actual ladder centreline or slide along the actual snake curve. Sample the matching SVG path by arc length, subtract its starting point and scale to the rendered board. Do not teleport or draw a straight line across a snake. Test 28 to 65 and 99 to 11. Interrupt the latter halfway and restore at 11 without a new roll.

### Truth or Dare

Use the party table, glass bottle, selectable wheel for the supported player count, numbered seats, group and difficulty badges and illustrated cards. Use actual seats in the same order on every client. Ease the neck or pointer to the host-confirmed choice. Flip the chosen card once, then leave text still. Support direct selection and existing modes. During a long prompt shrink the selector and keep Skip, Replace, Change topic and Leave accessible. Preserve consent, private exclusions, adult eligibility and voluntary participation. Do not store personal answers or transmit them to external services.

## 5. Dice investigation and correction

The user reports a six may disappear while a pawn remains outside its yard. Treat this as a real symptom requiring investigation. Do not assert that the generator is biased without evidence. A gap between sixes can occur naturally.

### Trace the path that actually runs

1. Reproduce in a disposable test profile. Trace request, authority, action ID, acting seat, match ID, accepted roll revision, face, pendingRoll, lastMove.roll, legal moves, consecutiveSixes, bonus, cancellation, next seat and displayed result. Keep diagnostics test-only. Do not record names, tokens or private hands.
2. At inspection, PlayOfflinePage and MatchHost used createSecureRandomSource().nextInt(1, 6) with inclusive bounds. The separate rollFairDie byte helper has tests. Confirm which implementation each runtime actually uses. A passing helper test alone cannot prove that the browser, bot, LAN and online paths work.
3. Examine chooseLudoBotAction's resolvedRoll default of 1, the engine's placeholder legal roll of 1, and every dispatch site. Ensure no placeholder can be committed as a production result. Do not assume either placeholder caused the report. Remove or isolate unsafe defaults if reachable. Preserve deterministic test injection.
4. LudoBoard currently renders pendingRoll ?? lastMove?.roll ?? 5 and SnakesBoard uses lastMove?.roll ?? 5. Replace any fabricated initial outcome with an explicitly unrolled state. Keep the latest confirmed face available even when a turn advances immediately, no pawn can move, a third six is cancelled, or the next move clears pendingRoll. Separate the rolled value from turn eligibility.
5. Check for stale PWA assets, repeated-face effect dependencies, accidental double dispatch, animation and bot races, filtering by token progress, reconnect resets and UI-only randomization. Cover both games, manual and bot turns and all transports. Report the precise failure layer with evidence. If the claimed suppression cannot be reproduced, retain a correct generator and report exactly what was tested.

### Required probability contract

Every accepted roll must be an independent uniform sample of 1, 2, 3, 4, 5 or 6. Each has probability 1/6 even immediately after a six. Never suppress or force a face, rebalance a short sequence, use a six-face shuffle bag, or adjust odds for a pawn, player or difficulty. Preserve an existing unbiased rejection sampler when correct. A valid byte implementation rejects 252–255 and maps the other 252 values by 1 + byte modulo 6. Do not substitute biased modulo-only sampling.

Validate seat, turn, phase and duplicate identity before generating a result. Online and LAN hosts choose the result. A remote client sends intent only and cannot supply a trusted resolvedRoll. Offline uses the local authority. Generate only when needed. Persist the accepted outcome with its event identity. A retry, animation completion, rerender, restore or reconnection never generates a replacement. Apply gameplay consequences after sampling, including the configured third-six rule.

### Every new roll must animate

Drive the die from a unique accepted roll event such as matchId plus authoritative roll revision. Use the same identity through pending and resolved states. A move revision alone must not trigger a second roll. If the current view cannot identify the event, add the smallest backward-compatible public roll record and update schemas, snapshots and tests. A fresh 6 after a 6 animates again. A second delivery of the original 6 does not. On initial hydration display the last committed face without replaying history.

Use the supplied six SVG faces in order with the die CSS transforms. Animate lift, tumble on two axes, settle and bounce for about 790 ms. Land exactly on the confirmed face. Disable repeated input during an outstanding request. Queue closely spaced live bot and bonus events so each accepted roll appears once during normal play. On reconnect or reduced motion snap to the latest confirmed state. Provide a flat SVG fallback, text result and one accessible announcement. Opponents must see the same face.

### Required regression coverage

- Exercise the real production sampling path using deterministic test inputs at its boundary. For byte sampling check all 256 values, 42 accepted values per face and four rejections. For 32-bit sampling check the correct rejection boundary, retry and endpoints. Never add a test-only control to the production client.
- Drive the same player's successive eligible rolls through 6, 2, 6 with the intervening legal moves and other seats' turns. A second six must be possible before the first pawn finishes. Test 6, 6, 6 with legal moves between rolls. Display the third six, cancel only its move under the applicable preset and preserve the earlier moves.
- Test 1, 2, 3, 4, 5, 6, 6 as distinct roll events. Require seven animation starts under normal motion, correct final faces and zero additional starts for duplicate events. Test rapid double tap, reconnect, background, orientation change, no legal move, bonus, bots and stale acknowledgements.
- Cover all-yard, one pawn outside, multiple outside, home lane and already finished pawns. Reject rolls after the match ends. Verify both games through offline and host flows. Use real end-to-end evidence where available.
- Record a diagnostic sample of 60,000 independent calls to the production sampler. Report face counts and repeat counts. About 10,000 observations per face are expected, not required exactly. A sample cannot by itself establish correctness. Keep statistical diagnostics separate from deterministic CI gates.

## 6. Animation engineering

Adapt roll, jump, glide and cancel to existing typed React components. Use a stable wrapper for board placement and animate a child in relative CSS pixels. Do not apply the final board position twice. Capture the previous confirmed position before moving, compute a route through intermediate cells, settle at the new position, and reset temporary offsets. Keep transforms separate from centring, board rotation and card fan layout.

Use one cancellable timeline per animated element. Clean up on unmount, resize, new match and state replacement. React effect replays must not double-submit moves or replay audio. On lost focus or recovery, cancel stale work and reconcile to the latest view. A cosmetic timeout must never advance the game.

| Interaction | Starting duration | Behaviour |
|---|---:|---|
| Control press and selection | 80–180 ms | Clear focus and immediate response |
| Card draw and play | 250–400 ms | Lift, travel, settle and short paper sound |
| Dice | 600–900 ms | Tumble once per new confirmed roll |
| Ludo and square hops | 100–160 ms per step | Arc and landing, cap long sequences near 1.5 seconds |
| Chess | 150–250 ms | Gentle lift and glide, knight arc up to 360 ms |
| Snake or ladder | 700–1,200 ms | Follow path, settle on final square |
| Party spin | 2–4 seconds | Decelerate to confirmed seat, allow skip |
| Results | Under 3 seconds | Show controls immediately |

Respect device and app reduced-motion settings. Replace travel with an immediate state change and short highlight. Preserve independent music, vibration and sound choices. No essential information may rely exclusively on motion, sound or colour.

## 7. Offline delivery and verification

Check the current Workbox glob list, manifest, build assets, service worker and readiness indicators. Include every gameplay dependency in the intended offline cache using versioned local paths. Ensure arbitrary runtime asset keys resolve in production and on LAN. Avoid duplicate copies and service-worker size warnings. Verify update migration and retain the last good cache until its replacement is ready. Never force a reload during a match. Display missing assets accurately.

Use pnpm as pinned in package.json. Reuse the current installation if valid. If installation is needed, use pnpm install --frozen-lockfile with no paid service. Review scripts first. Run these existing checks in a safe test environment and report actual results.

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

Add focused Vitest and Playwright tests. Use isolated ports and browser data. Do not terminate the user's server. If a check is blocked, identify why and continue independent checks. Do not run destructive commands to obtain a passing result.

### Acceptance gates

- Validate all 301 SVG references and every deck record. Check actual loads in the production build with no missing graphics, duplicate IDs or network dependency for local play.
- Capture each game at 390 × 844 and 1440 × 900, plus crowding checks at 320 × 568, 430 × 932 and short landscape. Check long names, large hands, stacked pawns, text zoom, keyboard, contrast, screen readers and reduced motion.
- Exercise the cached PWA with internet disabled, two isolated online browser sessions, and LAN hosting. Test real separate phones where available. State clearly which checks used emulation and which require physical hardware.
- Verify no private data leakage, no new mandatory account or billing requirement, no lost saved match and no duplicate actions. Measure load and animation performance where possible. Target 60 fps on capable devices and a lighter 30 fps fallback.
- Complete each mode using its real controls. Verify room exit, reconnection, rematch and consistent results. Do not pass a feature based solely on a mockup or the standalone Preview.html.

## 8. Final handoff

Return a summary per game, changed files and asset counts, before-and-after captures, test commands and outcomes, measured performance where available, unresolved issues and safe rollback instructions. For dice, distinguish confirmed cause, change made, regression evidence and remaining uncertainty. List any unverified physical-device checks. Keep changes local. Stop before deployment or external publication.

End of implementation instruction.

