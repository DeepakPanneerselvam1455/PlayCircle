import { RoomSocketClient } from '../../apps/web/src/adapters/roomClient.js';
import { io, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION } from '../../packages/core/src/index.js';
import { createPlayCircleServer } from '../../apps/server/src/index.js';

function emitAck<T = Record<string, unknown>>(
  socket: Socket,
  event: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; data?: T; code?: string; message?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      event,
      { requestId: `r-${Math.random().toString(36).slice(2)}`, protocolVersion: PROTOCOL_VERSION, ...payload },
      (res: { ok: boolean; data?: T; code?: string; message?: string }) => resolve(res),
    );
  });
}

describe('PlayCircle 4-player networked server integration', () => {
  let srv: Awaited<ReturnType<typeof createPlayCircleServer>>;
  let baseUrl = '';

  beforeAll(async () => {
    srv = await createPlayCircleServer({ host: '127.0.0.1', port: 0, mode: 'online' });
    const addr = srv.app.server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 3001;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await srv.close();
  });

  it('connects 4 isolated clients, enforces turn order, replays duplicate actionSeq, and starts match', async () => {
    const browser = new RoomSocketClient();
    const clients = [browser.connect(baseUrl), ...Array.from({ length: 3 }, () =>
      io(baseUrl, { transports: ['websocket'], forceNew: true }),
    )];
    await Promise.all(clients.map((c) => new Promise<void>((r) => c.once('connect', () => r()))));

    try {
      const [host, p2, p3, p4] = clients;
      if (!host || !p2 || !p3 || !p4) throw new Error('Missing test client');

      const created = await emitAck<{ roomId: string; roomCode: string; roomVersion: number; seatId: string }>(
        host,
        'room:create',
        {
          gameId: 'snakes-and-ladders',
          nickname: 'Deepak',
          avatar: 'circle',
          settings: { maxPlayers: 4, requireApproval: false, lockOnStart: true },
        },
      );
      expect(created.ok).toBe(true);
      const { roomId, roomCode } = created.data!;

      let latestVersion = created.data!.roomVersion;
      for (const [sock, name] of [
        [p2, 'Rahul'],
        [p3, 'Priya'],
        [p4, 'Arjun'],
      ] as const) {
        const joined = await emitAck<{ roomVersion: number }>(sock, 'room:join', {
          roomCode,
          buildId: '1.0.0',
          nickname: name,
          avatar: 'triangle',
        });
        expect(joined.ok).toBe(true);
        latestVersion = joined.data!.roomVersion;
      }

      for (const sock of clients) {
        const ready = await emitAck<{ roomVersion: number }>(sock, 'player:ready', {
          roomId,
          expectedRoomVersion: latestVersion,
          ready: true,
        });
        expect(ready.ok).toBe(true);
        latestVersion = ready.data!.roomVersion;
      }

      const started = await emitAck<{ matchId: string }>(host, 'game:start', {
        roomId,
        expectedRoomVersion: latestVersion,
      });
      expect(started.ok).toBe(true);
      const matchId = started.data!.matchId;

      // Out-of-turn roll from p2 must fail
      const wrongTurn = await emitAck(p2, 'game:action', {
        actionId: 'a-wrong',
        roomId,
        matchId,
        expectedVersion: 0,
        actionSeq: 1,
        type: 'ROLL_DICE',
        payload: {},
      });
      expect(wrongTurn.ok).toBe(false);
      expect(wrongTurn.code).toBe('WRONG_TURN');

      // Valid roll from host + exact duplicate replay returns identical version
      const rollPayload = {
        actionId: 'a-host-1',
        roomId,
        matchId,
        expectedVersion: 0,
        actionSeq: 1,
        type: 'ROLL_DICE',
        payload: {},
      };
      const gap = await emitAck(host, 'game:action', { ...rollPayload, actionSeq: 3, actionId: 'gap-test' });
      expect(gap.code).toBe('STALE_STATE');
      const sync = await browser.syncGame(roomId, matchId, 0);
      expect(sync.data?.nextActionSeq).toBe(1);
      expect(sync.data?.activeSeatId).toBe(created.data?.seatId);
      const firstRoll = await emitAck<{ version: number }>(host, 'game:action', rollPayload);
      expect(firstRoll.ok).toBe(true);
      const replayRoll = await emitAck<{ version: number }>(host, 'game:action', rollPayload);
      expect(replayRoll.ok).toBe(true);
      expect(replayRoll.data?.version).toBe(firstRoll.data?.version);
    } finally {
      for (const c of clients) c.disconnect();
    }
  });
});
