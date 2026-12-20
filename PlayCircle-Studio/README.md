# PlayCircle • SVG and motion library

Open Preview.html locally. No setup, login, server, subscription or network is required. Choose a game to try the artwork and animations. Click a thumbnail to download its SVG. The preview is a demonstration, not a live match or an edit to your app. It embeds a frozen copy of the artwork. Source files are organized separately.

## Files and compatibility

- manifest.json lists the standalone SVGs. All are original vector interpretations of the supplied design direction. They are scalable illustrations, not exact raster conversions. Text labels and board coordinates use system fonts. The card numbers, card symbols and chess pieces are drawn paths.
- cards/classic and cards/extreme include every face and a back. Each deck.json maps every generated ID to its face. Resolve paths from this library root, keyed by variant and ID. For example, both variants have c-1. Do not expose deck order or hidden cards to other clients. You can also resolve by the pair color and symbol. Multiple copies share one SVG. The optional Card-Instances ZIP expands the 272 copies for design tools.
- Classic has 54 faces, 108 card IDs. Extreme has 68 faces, 164 IDs. The current executable composition gives 4 × 36 coloured cards + 12 + 8 prism cards. Follow the actual builder over its stale 160-card comment. Do not change the rules or multiplicities for these assets.
- cards/actions includes light and dark standalone variants of the 12 symbol types. The optional 0 and 7 effects also have event badges in ui. Draw values use plus numerals. HOLD is a barred ring, FLIP is opposing arrows, HOLD_ALL has radial marks, PURGE_COLOR is a fan with a downward arrow. Prism faces carry a four-colour ring. Crimson diamond, cobalt circle, jade triangle and gold square match the client.
- ludo/board.svg uses violet, sky, emerald and amber in engine order. heritage.svg maps those same seat indices to red, green, yellow and blue. Use the corresponding pawns consistently. Both palettes also include numbered pawns 1–4. The token index is zero based. Reference the numbered file at index + 1.
- ludo/coordinates.json contains zero-based [column,row] positions. Convert to a centre with (coordinate + 1) × 60 in a 960 square. Yard progress −1 uses yards[seat][tokenIndex]. Progress 0–50 uses outer[(startIndex + progress) % 52]. Progress 51–56 uses lanesWithFinish[seat][progress − 51]. Group shared positions with small offsets and a count when needed.
- chess/pieces supplies white and black king, queen, rook, bishop, knight and pawn. Use one shared sprite per type per side, including promotions. Four boards have a8 upper left. Rotate positions for Black and overlay corrected notation if needed. Use markers for legal moves, captures, check, selection and last move.
- snakes/board.svg is the composed board. For dynamic highlights, layer tiles, individual routes and numbers in that order instead. Routes share a 1000-unit square and match the 10 ladders and 10 snakes in the game rules. routes.json contains SVG path data keyed by starting square. Centre of a token is at x=100×column+52 and y=100×row+58, rows from top and columns from left. Square 1 is bottom left. Keep decorative lines behind the labels.
- party contains the round table, bottle, Truth and Dare cards, group and level badges, numbered seats and wheels for 2–8 players. Use names and prompts from the session. Keep private answers outside the asset files. The selector is decorative and should stop at the confirmed participant.
- Prefer external img references. Each SVG defines private gradient IDs. If inlining multiple files, prefix their IDs and all matching references. Use accessible button names for actions and alt text for pieces. Do not make screenshots or SVG text the authoritative game state.

## Motion handoff

Load motion/playcircle-motion.js as a regular script. It exposes window.PlayCircleMotion with no dependency. Import motion/die.css. The die structure is a .pc-die-stage wrapper holding one .pc-die with six images from dice/1.svg to dice/6.svg in ascending order. Apply roll to .pc-die, not to its wrapper. Buttons, sound and announcements stay in your application.

    const M = window.PlayCircleMotion
    await M.roll(cube, confirmedFace)
    await M.jump(pawn, [[0,0],[40,0],[80,0]], 16, 155)
    await M.jump(knight, [[0,0],[-48,-96]], 28, 360)
    await M.glide(rook, [[0,0],[0,-96]], 200)

Points are pixel offsets relative to a stable absolutely positioned wrapper. Animate a child so the parent can handle sizing and centring. Set the parent to the final square and clear the child transform in the same render before the next turn. Sample snake or ladder path points via getPointAtLength, subtract the origin and scale to the actual rendered board width. Preview.html includes the examples.

Run a small hop per traversed square in Ludo and Snakes and Ladders. Use a larger knight arc and subtle optional lifts for other chess pieces. Keep both parts of castling synchronized. Motion never submits a second move. Respect reduced motion, which snaps to the final state. Cancel an obsolete animation with M.cancel(element), then render the latest authorized position.

Trigger a fresh roll on every new accepted roll ID, including bonus rolls and equal consecutive values. A component watching only the face value would miss repeated results. Suppress duplicate acknowledgements with the same ID. Set the roll button busy until the animation finishes. Update the visible number and accessible live region once. Follow the engine outcome even when no legal token can move. Apply the third-six rule separately.

M.randomFace() is a local preview utility using browser cryptographic random bytes and rejection sampling. Values 252–255 are discarded, leaving 42 equally likely inputs per face. Never call this for an online or LAN roll already decided by a host. In a real match the authority supplies the face. The preview’s demonstration hops and independent dice rolls are deliberately separate.

## Release notes

No app integration, live dice bug fix, gameplay test or deployment is part of this delivery. Copy only required assets during a future authorized integration. Cache those assets locally in the existing PWA. Avoid shipping the standalone preview and duplicate copies of artwork. Test low-end phones, both orientations, offline startup, interrupted motion, private hand visibility and remote synchronization before releasing.
