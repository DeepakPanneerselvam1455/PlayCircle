# PlayCircle V1.0 — System & Repository Architecture

- **Author:** Deepak P
- **Budget:** Strictly ₹0

```mermaid
flowchart TD
  Web["apps/web (React 19 + Vite + PWA + Workbox)"]
  Offline["Offline Adapter (Local Pure Engines + Dexie)"]
  Online["Online Server (apps/server: Fastify + Socket.IO)"]
  LAN["LAN Host (apps/lan-server: HTTP + QR + Launchers)"]
  MP["packages/multiplayer (Rooms, Seats, Ledgers, Expiry)"]
  Proto["packages/protocol (Zod Event & Storage Schemas)"]
  Core["packages/core (Engine Interfaces, Errors, CSPRNG)"]
  Store["packages/storage (Dexie IndexedDB v1)"]
  Bots["packages/bots (Fair PlayerView-Only Bots)"]
  G1["packages/game-snakes-ladders"]
  G2["packages/game-truth-or-dare (240 prompts)"]
  G3["packages/game-ludo"]
  G4["packages/game-cards (Prism Classic & Surge)"]
  G5["packages/game-chess (chess.js + Clocks)"]

  Web --> Offline
  Web --> Online
  Web --> LAN
  Web --> Store
  Offline --> G1 & G2 & G3 & G4 & G5 & Bots
  LAN --> Online
  Online --> MP & G1 & G2 & G3 & G4 & G5 & Bots
  MP --> Proto & Core
  Proto --> Core
  Store --> Proto & Core
  G1 & G2 & G3 & G4 & G5 --> Core
  Bots --> G1 & G3 & G4 & G5
```

## Key Invariants
1. Game rule packages contain zero React, DOM, Fastify, Socket.IO, or IndexedDB imports.
2. All 3 play modes (Offline, Online, LAN) execute the exact same pure TypeScript rule engines.
3. Networked random outcomes (dice rolls, shuffles, prompt draws) are resolved strictly by the authoritative host.
4. Card hands and Truth or Dare comfort exclusions are isolated per seat via `getPlayerView(state, seatId)`.
