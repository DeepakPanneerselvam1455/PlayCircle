# PlayCircle — Socket.IO Event Contracts

Protocol version: `1.0.0` · Max inbound event size: `16 KiB` (`16384` bytes).
All schemas live in [events.ts](file:///c:/Users/Deepak/Desktop/PlayCircle/packages/protocol/src/events.ts).

| Event | Direction | Permission | Key Fields | Notes |
| --- | --- | --- | --- | --- |
| `room:create` | C → S | Any | `requestId`, `protocolVersion`, `gameId`, `nickname`, `avatar`, `settings` | Deduplicated by `requestId`; allocates 6-char unambiguous code. |
| `room:join` | C → S | Any | `roomCode`, `buildId`, `nickname`, `avatar`, `pin?` | Checks lock, capacity, PIN, approval queue. |
| `room:approve` | C → S | Host | `roomId`, `expectedRoomVersion`, `pendingId`, `allow` | Emits `room:approved` or `room:denied` solely to waiting socket. |
| `room:kick` | C → S | Host | `roomId`, `expectedRoomVersion`, `targetSeatId` | Revokes seat session token immediately. |
| `room:transfer-host` | C → S | Host | `roomId`, `expectedRoomVersion`, `targetSeatId` | Also runs automatically after 30s host disconnect. |
| `room:settings` | C → S | Host | `roomId`, `expectedRoomVersion`, `settings` | Resets readiness for all seats. |
| `room:lock` | C → S | Host | `roomId`, `expectedRoomVersion`, `locked` | Blocks new joins when `true`. |
| `room:leave` | C → S | Seat | `roomId` | Revokes credential; transfers host if needed; destroys empty room. |
| `player:ready` | C → S | Seat | `roomId`, `expectedRoomVersion`, `ready` | Allowed only in `lobby` phase. |
| `player:reconnect` | C → S | Token | `roomId`, `lastSeenVersion`, `confirmTakeover`, `token` | Rotates generation & token without extending 12h expiry; 120s grace. |
| `game:start` | C → S | Host | `roomId`, `expectedRoomVersion` | Requires `>= 2` ready players (2 for Chess). |
| `game:action` | C → S | Seat | `actionId`, `actionSeq`, `matchId`, `expectedVersion`, `type`, `payload` | Bounded 64-ack ledger per seat; rejects conflicts & evicted seqs. |
| `game:sync` | C → S | Seat | `roomId`, `matchId`, `lastSeenVersion` | Returns fresh filtered view + `nextActionSeq`. |
| `game:rematch` | C → S | Seat | `roomId`, `matchId` | Returns room to lobby, clears readiness & ledgers. |
| `room:update` | S → C | Seat | `roomVersion`, `phase`, `locked`, `seats`, `settings`, `pendingJoiners?` | `pendingJoiners` sent to Host only. |
| `game:state` | S → C | Seat | `matchId`, `version`, `phase`, `activeSeatId`, `view` | Strictly filtered per seat. |
| `game:finish` | S → C | Room | `matchId`, `finalVersion`, `reason`, `durationMs`, `placements` | Emitted exactly once on terminal state. |

## REST Endpoint
- `GET /health` → `{ status: "ok", mode, protocolVersion, uptimeMs, activeRooms }` (no secrets).
