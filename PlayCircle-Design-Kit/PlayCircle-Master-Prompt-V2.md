# PlayCircle gameplay redesign V2

## Assignment for the implementation team
Act as the lead game UI designer, interaction designer, illustrator and frontend engineer for the existing PlayCircle PWA. Once implementation is authorized, redesign the six in-match screens described here. Make each feel like a physical place where friends are playing together. Keep the next legal action obvious at a glance.

## Nonnegotiable constraints
Work within ₹0 upfront and ₹0 per month. Use the current web application and existing laptop host. No APK, app-store packaging, native client, paid service, new account requirement, advertising, cloud AI calls or runtime asset downloads from third parties. Preserve offline, online room-code and trusted local Wi-Fi play wherever currently supported.

Read repository instructions and inspect the current build before editing. Identify the actual renderers, routes, event handlers, tests and cached build. Check for a waiting service worker before comparing screens. Never replace a live build during a match. Record the baseline first. Respect unrelated edits and keep the redesign reversible.

## How to use this package
Open the six landscape and six portrait images alongside this prompt. Treat them as original art direction for lighting, hierarchy, material and atmosphere. Build separate interactive layers from the engine view. Never use a screenshot as the playable board, bake labels into backgrounds or place invisible buttons over a mockup.

The images are concept illustrations. Correct illustrative card ranks, totals, grid geometry, captured material and numbering using real state. Use original PlayCircle branding and properly licensed resources. Do not reproduce another publisher’s interface, audio, logos or protected artwork.

Pages 3–8 show landscape scenes, 11–16 cover their portrait counterparts and 17–19 specify multiplayer, dice fairness and artwork. This document requests future work. Do not edit a repository without explicit authorization.

## Scope boundary
Keep the landing page, player homepage and lobby intact apart from navigation into and out of matches. Treat this brief as a presentation supplement to the V3.0 plan. Existing rules, player privacy, timing and supported seat limits govern. Report missing engine capabilities as separate work. Never invent a live feature, win, connection state or bot.


# Shared match experience

## Entering a match
Replace normal website navigation, profile editor, diagnostic text and footer with a viewport-filling match surface. Use a dynamic viewport height with safe-area padding. Offer optional browser fullscreen after a user gesture and a reliable exit. Play must still work if fullscreen is unavailable. Do not force rotation.

Use a compact menu and game title at the upper left. Place sound and settings at the upper right. Keep a connection warning visible only when relevant. Put rules, accessible text view, supported reactions and confirmed Leave inside the menu. Never cover the active player, board, timer or required action.

## Visual language
Aim for about 80–90% of the available scene for play where space permits. Preserve legibility before decoration. Use a dark navy outer frame, warm white labels, one bold display face for headings and a restrained sans serif for controls. Bundle fonts locally or use system fallbacks. Reserve tabular numerals for clocks and counts.

Use consistent light from above left, contact shadows beneath resting pieces and softer shadows under lifted ones. Keep texture subtle beneath symbols. Use gold sparingly for active turns, paired with text or shape. Give every game its own material palette. Avoid generic dashboard panels, emoji pieces, flashing lights and constant particles.

## Seats and states
Render player names, avatar or symbol fallback, active turn, public score or count, connection status and optional bot difficulty. Order seats consistently relative to the local player. Keep the order stable when a player reconnects. Distinguish your turn, waiting, submitting, disconnected, spectating and finished. Show only supported states.

Show a restrained winner spotlight, standings, duration when available, Rematch and Return to lobby. Respect ties, draws and cancelled matches. Never invent results. Restore focus to the next useful control when a dialog closes.

## Responsive behaviour
Design separately for landscape and portrait. Keep primary actions within reach and move secondary panels into sheets. Fit square boards to the smaller available dimension without stretching. Hide decorative scenery before shrinking the board. Allow accessible scrolling for long content and large text.


# Classic Cards

![Classic Cards art direction](Mockups/01-Classic-Cards.png)

## The emerald lounge
Use a broad elliptical walnut table, brass trim and emerald felt under warm light. Emboss the PlayCircle orbit motif faintly into the felt. Pair a navy and gold geometric back with satin faces, thin paper edges and large corner indices. Use the actual game colours and original action symbols. The illustrated K, Q and J are placeholders. Exclude ranks outside the real deck.

## Table choreography
Seat opponents around the far rim with concealed fans and authoritative counts. Show the draw stack and discard side by side, active colour and direction between them, and the local hand along the near edge. Raise legal selections. Support tap, keyboard and drag. Invalid drops return gently. Show Last card, Catch, colour selection and challenge options only when allowed.

## Phone layout and checks
Start around 100 × 140 px per desktop card and 68 × 95 px on phones. On portrait screens compress opponents into a shallow arc. For 20 or more cards use a scrollable, expandable hand and a selected-card preview. Keep the chosen card and action visible. On shared devices show a neutral pass screen before revealing the next hand. Test a missed announcement, reversed direction and challenge resolution without exposing private cards.


# Extreme Cards

![Extreme Cards art direction](Mockups/02-Extreme-Cards.png)

## The copper arena
Reuse the card interaction model with a distinct scene. Use black volcanic stone (#09080E), crimson felt (#421321), copper edges (#CE8646), amber highlights (#FFB547) and dark foil backs. Reserve sparks for a confirmed penalty change. Keep the centre readable after all effects end.

## Decisions under pressure
Position the total penalty above the piles and the last draw value on the discard. Show who must respond and the legal choices. For a pending total of 12 after a +6, display Take 12 separately from any legal response. Never use the total as the minimum response. Do not display fixed example values in production.

Use a short impact pulse, then a single staggered deal for a large draw. Animate confirmed swaps between seats and rotation in the current direction with backs only. Mark approaching elimination using both text and colour. Preserve the player’s location when eliminated and show only the public state.

## Phone layout and checks
Stack the penalty, pile and hand vertically. Reserve a fixed action area so a growing count cannot push the response off screen. Test a long hand, a direction reversal, a swap interrupted by reconnect and a threshold crossing. The accessible announcement must state the total once. Do not replay the penalty on a refresh.


# Ludo

![Ludo art direction](Mockups/03-Ludo.png)

## A lacquered tabletop
Build the playable board in LudoBoard.tsx or its current equivalent. Replace the token-progress panels as the primary view. Use an accurate 15 × 15 SVG coordinate system, ivory enamel tiles, coloured home lanes, recessed starting wells, safe stars and a polished wooden edge. Derive each square, start, path and finish from the rule engine. Keep a synchronized text alternative.

## Physical pawns and dice
Shape pawns with a round glossy head, slim neck, circular foot and contact shadow. Give each colour a distinct secondary marking. Show four tokens per seat in the standard preset. Offset co-located pawns within the cell. If selection becomes ambiguous, show a count and an accessible chooser for legal tokens.

Set an ivory die near the active seat with recessed pips. A tap sends one roll request. Land on the confirmed face, highlight legal pawns, preview the requested path and hop along confirmed squares. Show capture return, safe arrival, bonus and home feedback without obscuring the next turn.

## Phone layout and checks
Use paired player strips above and below a square board on phones. Keep the roll action close to the thumb without covering squares. Verify all four routes, simultaneous occupancy, exact home entry, capture plus bonus and the third-six rule. Do not derive lane lengths or token counts from the illustration.


# Chess

![Chess art direction](Mockups/04-Chess.png)

## A quiet study
Build a precise top-down 8 × 8 board in ChessBoardView.tsx or equivalent. Use an original or appropriately licensed Staunton SVG set in ivory and ebony. Each piece must read by silhouette. Replace Unicode pieces and the fixed narrow board cap. Start with warm ivory and sage tiles. Put room scenery outside the playing area and provide a plain focus mode.

## Competitive layout
Place opposing player strips, captured pieces and synchronized clocks directly above and below the board. Emphasize only the active clock. On desktop add paired moves, review controls, return-to-live, draw actions and confirmed resignation on the right. Use a collapsible sheet on mobile. Derive captures from play. After 1.e4 e5 both capture trays must be empty despite the concept image.

## Interaction and checks
Support click or tap, drag and keyboard moves, board flip, legal dots, capture rings, source and destination highlights, and a distinct check cue. Show four illustrated promotion choices. Keep castling synchronized. Preserve existing draw claims, history and clock rules. Never pause a timed game for a visual effect or settings overlay. Test a promotion near expiry and a reconnect while viewing history. Leave premoves and additional palettes optional.


# Snakes and Ladders

![Snakes and Ladders art direction](Mockups/05-Snakes-and-Ladders.png)

## The jungle expedition
Use a carved timber border, parchment and pale jade tiles, jewel tokens, a river and foliage outside the board. Build SnakesBoard.tsx or equivalent as a precise 10 × 10 serpentine grid. Start at bottom left and finish at top left. Render every number from 1 to 100 exactly once. The concept image omits some labels. Never trace its numbering or use it as a board map.

## Visible routes
Use engine-defined endpoints for illustrated SVG snakes and ladders. Draw expressive heads, tapered bodies, scales and runged wood rails. Reserve a clear corner for each number. Route decorations away from labels and make decorative layers ignore pointer input. Reuse the same curve for a snake and its token motion. Climb ladders along their centreline. Show a treasure marker beside 100 without hiding its number.

## Phone layout and checks
Place standings and a chunky die in the right margin on wide screens. On phones, use a compact status strip and a roll button below the board. Show whose turn it is separately from who is leading. Label multiple tokens on the same tile. Verify every jump endpoint. With the original preset, interrupt a slide from 99 to 11 and verify the refreshed token remains at 11 without a second roll.


# Truth or Dare

![Truth or Dare art direction](Mockups/06-Truth-or-Dare.png)

## The evening lounge
Place a polished round table and emerald glass bottle beside two oversized illustrated cards. Use cyan for Truth, violet for Dare and soft gold for the selected player. Keep the lounge behind the action softly blurred. The bottle is a decorative selector. Offer a wheel or direct pick for players who prefer it.

## Selection and consent
Preserve Friends, Lovers and Married Couples with the four existing difficulty levels. Apply private comfort limits and excluded topics before drawing. Require appropriate agreement for sensitive categories. Never reveal whose preferences limited a prompt. Do not store personal answers or send them to an external service.

Animate one host-confirmed selection. Slow the bottle until the neck points at the chosen avatar. Show the name in text. Flip the chosen card to reveal the local prompt. Keep Skip, Replace, Change topic and Leave accessible. Skipping carries no penalty. Do not score sensitive disclosures.

## Phone layout and checks
Stack the table above the two equal-size choices. Collapse the table into a player badge while displaying a long prompt. Use generous type and a scrollable prompt area with unobstructed actions. Test long names, a departing player, a depleted pack and reduced motion. If filters exclude everything, invite the group to change categories or end the round. Never silently relax exclusions.


# Motion and engineering

## Render confirmed outcomes
Keep the existing React and TypeScript stack. Inspect current component names, especially PrismCardsView, LudoBoard, ChessBoardView, SnakesBoard and TruthOrDareView. Share match controls, seats, clocks, audio, dice and result dialogs. Keep each scene independent of the transport and game engine.

Use layered HTML, CSS transforms, original SVGs and compressed local scenery first. Consider a small lazy-loaded 3D die only if profiling justifies it. Provide a flat fallback. No full-scene WebGL requirement. Organize shared assets under common and separate game folders for boards, pieces, card faces, backs, textures and effects. Track creator, licence, attribution and file size for every shipped asset.

## Motion and audio targets
- Buttons 80–120 ms, hover 150 ms and selection 180 ms. Deal in staggered batches. Draw in 250–350 ms and play in 250–400 ms. Use soft paper sounds.
- Dice 600–900 ms with a short bounce. Hop pawns 100–160 ms per square and cap long sequences. Slides 700–1,200 ms. Use small landing taps, dice rattle and a distinct capture cue.
- Chess moves 150–250 ms with a quiet wooden tap. Bottle spin 2–4 seconds, skippable. Keep victory effects under 3 seconds with immediate controls.
- Unlock audio after user interaction. Separate music, effects and vibration. Respect saved preferences and reduced motion. Replace long journeys with a highlight and text. No essential information may depend on sound, vibration or motion.

## Synchronization and privacy
Submit one command per committed gesture. Keep the engine as the sole authority for legal moves, clocks, rolls, payment of penalties and outcomes. Never calculate a second result in an animation callback. Key transitions by match and revision. Cancel stale transitions on resume, resize or reconnect and render the newest authorized view.

During disconnect show a read-only view and Rejoin. Never expose hidden cards in public state, the DOM, accessibility labels, logs or local previews. Hide a shared hand on backgrounding. Keep server and local saves compatible. No cloud fallback for offline games.


# Delivery and verification

## Implementation order
1. Record current routes, screenshots, supported presets, tests and missing features. Build the shared viewport and one working Classic Cards scene as the visual benchmark. Review a normal turn, a large hand and a phone layout before scaling the pattern.
2. Build Ludo and Chess with real coordinate mapping. Then finish Extreme Cards, the illustrated jungle board and the party selector. Reuse behaviour while keeping the artwork distinct.
3. Finish motion, audio, accessibility and offline caching. Keep optional themes, spectator enhancements, reactions and advanced effects separate from core acceptance. Do not add new game rules to achieve a visual effect.

## Evidence required before sign-off
- Capture all six working scenes at 1440 × 900 and 390 × 844. Also check 320 px width, a short landscape phone, tablet, desktop and 200% text zoom. No clipped controls, distorted boards or inaccessible content. Keep ordinary controls around 44 CSS pixels or larger. Give small board cells an enlarged selection alternative.
- Test keyboard-only turns, focus restoration, visible focus, screen-reader announcements, colour-independent cues and reduced motion. Target WCAG 2.2 AA. Check normal text contrast at 4.5 to 1 or better.
- Complete a cached offline round, a private online room and a laptop LAN match without internet where supported. Verify readiness per game, missing assets, offline relaunch, high latency, duplicate input, refresh and reconnect during motion. Never invalidate a good active cache until its replacement is ready.
- Aim for 60 fps on a capable device and a lighter 30 fps mode on a modest phone. Measure real frame times, cold and warm load, cache cost and memory over repeated rematches. Disable particles and expensive lighting first. Record hardware and results.
- Return a change summary, changed files, before-and-after captures, asset register, commands run, test results, outstanding issues and rollback steps. Distinguish measured results from goals. Stop before deployment, billing changes, destructive data resets or unrelated rewrites.

All twelve PNGs are static concepts. See the following pages for portrait layouts, fair dice and asset delivery. Production screenshots and test results must come from the implemented application.

# Classic Cards on mobile

![Mobile portrait concept](Portrait/01-Classic-Cards.png)

## Build the hand first
Use the full width for the foreground hand. Against emerald felt, show warm stock edges, real thickness, a soft contact shadow and a tiny reflected highlight. Use a consistent 5:7 printed face, a dominant central numeral or action illustration, and two matching corner indices rotated 180 degrees from each other. Underline 6 and 9.
## Keep the table readable
Arrange opponents around the upper arc. Keep draw and discard near the centre. Reserve the lower third for a curved hand and a persistent action area. Expose the rank on every visible card. On tap, lift the selection and enlarge it above neighbouring cards. A second tap or Play confirms.
## Test the boundary
At 390 px wide test 2, 4 and 6 seats where supported. Try 1, 7 and 24 cards. Never shrink into unreadable chips. Offer a scrolling fan and full-size preview. Only offer Last card during its legal window.

# Prism Surge on mobile

![Mobile portrait concept](Portrait/02-Extreme-Cards.png)

## Replace the screenshot layout
The supplied desktop screenshot leaves wide areas of empty felt and separates a small straight row of cards from the table. In both orientations bring the hand onto the near rail. Fill the central face with actual printed action art. Keep ornament behind it. Replace font glyph combinations with drawn vectors.
## One decision at a time
Distinguish the accumulated penalty from the last card’s value. Show Stack +6 only for a legal selected +6. Take 12 is an example, never a constant. Replace the permanent colour bar with a four-choice sheet only during a valid colour decision. Include colour names and matching suit marks.
## Touch and motion
Keep both choices above the safe area. On a stack, slide the chosen card into the pile and update the total once. For a large draw, use a short staggered batch with an accurate count. Separate the penalty flash from the player turn indicator.

# Ludo on mobile

![Mobile portrait concept](Portrait/03-Ludo.png)

## Protect board geometry
Lay out two player strips, a full-width square board, the remaining players and a thumb-accessible die. On short phones remove decorative margins first. Keep all four yards, home lanes and safe squares accurate. Use engine coordinates for every token and hit area.
## Tactile movement
Glossy pawns need a round head, narrow neck, wide base and soft shadow. Lift only legal choices after the confirmed roll. When pieces share a square show a grouped count and a large accessible picker. Move by small hops. Animate a capture back to the correct yard.
## Show the real die
Land the die on its committed value. Keep that result visible until the next roll. If the preset cancels a third six, show the six and explain why the turn ends. Never substitute another face to make the animation look varied.

# Chess on mobile

![Mobile portrait concept](Portrait/04-Chess.png)

## Give the board priority
Size the square board to the available width. Align the opponent above and the local player below. The active clock gets the strongest contrast. Use tabular numerals, restrained highlights and sculpted pieces with unmistakable silhouettes.
## Protect thinking time
Collapse the move list below the board into a drawer. Keep Flip, Draw and confirmed Resign reachable. A review position must display Return to live. Keep the official clock running during dialogs and navigation.
## Test on a small screen
Provide tap selection and drag alternatives. Promote through a four-piece tray anchored away from the target square. Clear obsolete highlights after a new revision. Test rotated coordinates, check, castling and en passant. Derive all characters, material and legal actions from the current state.

# Snakes and Ladders on mobile

![Mobile portrait concept](Portrait/05-Snakes-and-Ladders.png)

## Make the route legible
Use a compact roster above the board and a broad Roll dice action below. Keep scenery outside the central square. Reserve a consistent corner for numbers so the painted snakes and ladders never conceal destinations.
## Follow the path
Animate the roll, advance to the landed square, then follow the snake curve or ladder axis. Use a short landing sound and one accessible announcement of the final position. Skip intermediate motion on resume.
## Correct the illustration
Generate the full grid from the game configuration. Verify 100 distinct labels, alternating row direction, endpoints and the real square of every token. The concept artwork is illustrative. Do not infer snake locations from the painted board. Apply the same fair die rules used in Ludo.

# Truth or Dare on mobile

![Mobile portrait concept](Portrait/06-Truth-or-Dare.png)

## Two stages
During selection, show all active friends around the bottle. During the decision, emphasize the chosen name and present Truth and Dare as equal, large tactile cards. On long prompts compress the table to a small selected-player badge.
## Animate the decision
The host chooses from eligible participants only. The bottle eases to the confirmed player. Flip the selected card once, then hold the prompt still. In reduced motion show the selected name and prompt directly. Never let animation determine the outcome.
## Keep choice private
Keep Skip and Change topic visible without scrolling. Offer Replace and Leave without a penalty. Never display private exclusions, save answers or expose the previous prompt unintentionally on shared-device handoff. If someone leaves, cancel an unresolved turn for that seat and refresh eligibility.

# Multiplayer and private hands
## What every friend sees
Online and LAN players see the same confirmed public match concurrently. Each device renders its own seat at the bottom, including its own private face-up cards. Other seats show card backs and public counts only. Rotate the visible seating order around the viewer without changing the actual turn order. Draw direction arrows and identify the active player in words.
## Layout by seat count
- Two seats. Put the opponent directly across from the player. Enlarge the two piles and hand rather than leaving empty table edges.
- Three or four seats. Use left and right shoulders with the far seat centred for four. On portrait, compress those opponents into one upper arc.
- Five or six seats. Use up to five compact opponent medallions over two staggered rows. Replace large hidden fans with a short back stack and exact count. Show full names on focus or tap. Keep every count visible.
## Shared play does not grant simultaneous moves
Allow only the active player’s legal action except explicit reactions such as a challenge or catch. The authority serializes requests, rejects stale revisions and handles a retry once. Two devices claiming a catch produce one decision. Show pending, waiting, disconnected and rejoin states without hiding the last public result.
On one phone, display the public table and require a pass screen with the next name and Reveal my hand. Hide the previous hand before the next player sees the device. Hide again on background, refresh and seat change. Never show all private hands simultaneously.
## Four-phone acceptance test
Connect A, B, C and D. Confirm each sees only their own hand. Let B play and retry the same action after a dropped acknowledgement. All four must converge on one version and identical public counts. Rotate C’s phone, reconnect D and verify that neither sees another seat’s cards or repeats the move.

# Fair dice and Ludo regression
## Treat the reported issue as unverified
Investigate the report that six appears once and then disappears until a token finishes. First reproduce and trace the existing roll source, accepted value, legal moves, saved state and displayed die. Check for filters tied to an active pawn, yard state, finishing, previous results, bot difficulty or six counters. Check for an animation displaying an old face. Fix the proven cause only when code changes are authorized.
## Required distribution
Each accepted roll must be a fresh independent draw. Every face from 1 to 6 has probability 1/6, about 16.67%, regardless of previous results and token positions. Long gaps and consecutive sixes are possible. Never force six after a drought, suppress repeats, shuffle six faces in blocks or tune odds for anyone.
- Online and LAN. Generate once at the authoritative server using Node crypto.randomInt(1, 7). Same device. Use crypto.getRandomValues on one unsigned byte. Reject bytes 252–255 and resample. Return 1 + (byte modulo 6). This gives exactly 42 accepted byte values per face.
- Validate the active seat and roll phase first. Store the accepted face with its action ID and turn revision. Retry or refresh must reuse the stored result. Animate that face. Apply release, bonus and third-six rules afterwards. Never reroll on a blocked move. Keep roll generation independent from eligibility.
## Evidence required for a fix
Inject 6, 2, 6 while the first pawn remains outside. Verify a second six before any pawn finishes. Use 6, 6, 6 to check that the third six is recorded and its move cancelled where configured. Exercise all-yard, one-out, near-home and finished states for humans and bots on all three transports.
Exhaustively test the byte mapping and rejection branch. Record all face counts in a diagnostic run of 60,000 independent rolls, expecting roughly 10,000 per face. Inspect repeat rates, gaps and results by board state. Treat sampling as diagnostic evidence. Exact balance is neither required nor proof. Report the cause, regression test and results separately.

# Artwork library and handoff
## Use the companion asset folder
The supplied PlayCircle-Assets folder is separate from the source repository. It contains 52 sample faces, two backs, four standalone icons, four pawns, a README and a manifest. It is a starter set. The count of art files does not define the game deck. Never install the mockup screenshots as game assets.
- cards/faces. Four colour families with 0–9, skip, reverse and draw-two. Mirror each printed index and keep a clear centre. Use the same suit key in the hand, discard and colour picker. Crimson diamond, cobalt circle, jade triangle and gold square are the starter mapping. Verify it against the game configuration.
- cards/backs. Use the navy orbital back for Classic and a distinct foil finish for Extreme. Extend the set with original illustrations for any missing legal action including swaps, wilds and large penalties. Validate all face IDs before release.
- icons. Store original action art separately from menu, audio, turn and connection icons. Provide accessible names and visible explanations for unfamiliar effects.
- ludo/pawns. Keep four colour variants and a non-colour mark. Add local boards, dice faces, shadows, effects and audio under clearly named sibling folders as needed.
## Integration after approval
Map semantic asset IDs to local URLs using a versioned manifest. Keep deck multiplicity, positions and interaction labels in the engine and UI. Add creator, licence, revision and file size to the production inventory. Validate SVG viewboxes, duplicate IDs, missing files and case-sensitive paths. Avoid runtime font dependencies for critical action symbols.
## Sign-off
Inspect six portrait screens alongside their landscape companions. Test 320 × 568, 390 × 844, 430 × 932 and rotated landscape, including large text, long names, reduced motion and a slow phone. Provide before-and-after evidence, a per-game asset list, motion checks, privacy results and the dice investigation separately. Keep ₹0 and PWA-only as release gates.