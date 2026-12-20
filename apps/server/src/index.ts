import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import { Server as SocketIOServer } from 'socket.io';
import {
  MAX_EVENT_PAYLOAD_BYTES,
  PROTOCOL_VERSION,
  PlayCircleError,
  generateOpaqueToken,
  type PlayerSeat,
} from '@playcircle/core';
import {
  GameActionRequestSchema,
  GameRematchRequestSchema,
  GameStartRequestSchema,
  GameSyncRequestSchema,
  PlayerReadyRequestSchema,
  PlayerReconnectRequestSchema,
  RoomApproveRequestSchema,
  RoomCreateRequestSchema,
  RoomJoinRequestSchema,
  RoomKickRequestSchema,
  RoomLeaveRequestSchema,
  RoomLockRequestSchema,
  RoomSettingsUpdateRequestSchema,
  RoomTransferHostRequestSchema,
} from '@playcircle/protocol';
import { RoomManager, type ManagedRoom } from '@playcircle/multiplayer';
import { MatchHost } from './match-host.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadRootEnv(): void {
  const envPath = path.resolve(__dirname, '..', '..', '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadRootEnv();

export interface PlayCircleServerOptions {
  host?: string;
  port?: number;
  allowedOrigins?: string[];
  mode?: 'online' | 'lan';
  staticDir?: string;
}

interface SocketIdentity {
  roomId: string;
  seatId: string;
  generation: number;
}

function failAck(requestId: string, err: unknown) {
  if (err instanceof PlayCircleError) {
    return {
      requestId,
      ok: false as const,
      code: err.code,
      message: err.message,
      retryable: err.retryable,
      ...(err.currentVersion !== undefined ? { currentVersion: err.currentVersion } : {}),
    };
  }
  return {
    requestId,
    ok: false as const,
    code: 'INVALID_PAYLOAD' as const,
    message: err instanceof Error ? err.message : 'Request failed.',
    retryable: false,
  };
}

export async function createPlayCircleServer(options: PlayCircleServerOptions = {}) {
  const mode = options.mode ?? 'online';
  const host = options.host ?? (mode === 'lan' ? '0.0.0.0' : '127.0.0.1');
  const port = options.port ?? Number(process.env.PORT ?? 3001);
  const staticDir =
    options.staticDir ?? path.resolve(__dirname, '..', '..', 'web', 'dist');

  const app = Fastify({
    logger: false,
    bodyLimit: 32 * 1024,
  });

  await app.register(fastifyCookie);

  // Basic security headers
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'same-origin');
    return payload;
  });

  const roomManager = new RoomManager({ maxRooms: Number(process.env.MAX_ROOMS ?? 100) });
  const matchHost = new MatchHost();
  const socketIdentity = new Map<string, SocketIdentity>();
  const startedAt = Date.now();

  app.get('/health', async () => ({
    status: 'ok',
    mode,
    protocolVersion: PROTOCOL_VERSION,
    uptimeMs: Date.now() - startedAt,
    activeRooms: roomManager.getRoomCount(),
  }));

  if (fs.existsSync(staticDir)) {
    await app.register(fastifyStatic, {
      root: staticDir,
      prefix: '/',
      wildcard: true,
    });
    app.setNotFoundHandler((request, reply) => {
      if (
        request.url.startsWith('/api/') ||
        request.url.startsWith('/socket.io/') ||
        request.url.startsWith('/assets/')
      ) {
        reply.code(404).send({ error: 'Not found' });
        return;
      }
      reply.sendFile('index.html');
    });
  }

  await app.ready();

  const io = new SocketIOServer(app.server, {
    maxHttpBufferSize: MAX_EVENT_PAYLOAD_BYTES,
    cors: {
      origin: options.allowedOrigins ?? true,
      credentials: true,
    },
  });

  const emitRoomUpdate = (room: ManagedRoom) => {
    for (const seat of room.seats) {
      if (!seat.socketId) continue;
      io.to(seat.socketId).emit('room:update', roomManager.toPublicUpdate(room, seat.isHost));
    }
  };

  const emitMatchState = (room: ManagedRoom, matchId: string) => {
    const state = matchHost.getMatch(matchId);
    if (!state) return;
    const now = Date.now();
    for (const seat of room.seats) {
      if (!seat.socketId) continue;
      io.to(seat.socketId).emit('game:state', {
        roomId: room.roomId,
        matchId: state.matchId,
        version: state.version,
        phase: state.phase,
        activeSeatId: state.activeSeatId,
        serverNow: now,
        deadlineMs: null,
        view: matchHost.getPlayerView(state, seat.seatId),
      });
    }
    if (state.phase === 'finished' && state.result) {
      room.phase = 'finished';
      room.finishedAt = now;
      io.to(room.roomId).emit('game:finish', {
        roomId: room.roomId,
        matchId: state.matchId,
        finalVersion: state.version,
        reason: state.result.reason,
        durationMs: state.result.durationMs,
        placements: state.result.placements.map((p) => ({
          seatId: p.seatId,
          nickname: p.nickname,
          place: p.place,
          ...(p.score !== undefined ? { score: p.score } : {}),
        })),
      });
      emitRoomUpdate(room);
    }
  };

  const housekeepingTimer = setInterval(() => {
    const result = roomManager.runHousekeeping(Date.now());
    for (const roomId of result.destroyedRooms) {
      matchHost.deleteMatch(roomId);
    }
    for (const transfer of result.transferredHosts) {
      const room = roomManager.getRoom(transfer.roomId);
      if (room) emitRoomUpdate(room);
    }
  }, 5000);
  housekeepingTimer.unref?.();

  io.on('connection', (socket) => {
    socket.on('room:create', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomCreateRequestSchema.safeParse(raw);
      if (!parsed.success) {
        ack?.(failAck(reqId, new PlayCircleError('INVALID_PAYLOAD', parsed.error.issues[0]?.message)));
        return;
      }
      try {
        const res = roomManager.createRoom({
          requestId: parsed.data.requestId,
          gameId: parsed.data.gameId,
          nickname: parsed.data.nickname,
          avatar: parsed.data.avatar,
          socketId: socket.id,
          settings: {
            maxPlayers: parsed.data.settings.maxPlayers,
            requireApproval: parsed.data.settings.requireApproval,
            lockOnStart: parsed.data.settings.lockOnStart,
            ...(parsed.data.settings.pin ? { pin: parsed.data.settings.pin } : {}),
            ...(parsed.data.settings.preset ? { preset: parsed.data.settings.preset } : {}),
            ...(parsed.data.settings.options ? { options: parsed.data.settings.options } : {}),
          },
        });
        void socket.join(res.room.roomId);
        socketIdentity.set(socket.id, {
          roomId: res.room.roomId,
          seatId: res.seatId,
          generation: 1,
        });
        ack?.({
          requestId: parsed.data.requestId,
          ok: true,
          data: {
            roomId: res.room.roomId,
            roomCode: res.room.roomCode,
            roomVersion: res.room.roomVersion,
            seatId: res.seatId,
            sessionToken: res.sessionToken,
          },
        });
        emitRoomUpdate(res.room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:join', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomJoinRequestSchema.safeParse(raw);
      if (!parsed.success) {
        ack?.(failAck(reqId, new PlayCircleError('INVALID_PAYLOAD', parsed.error.issues[0]?.message)));
        return;
      }
      try {
        const res = roomManager.requestJoin({
          roomCode: parsed.data.roomCode,
          nickname: parsed.data.nickname,
          avatar: parsed.data.avatar,
          ...(parsed.data.pin ? { pin: parsed.data.pin } : {}),
          socketId: socket.id,
        });
        if (res.status === 'pending') {
          ack?.({
            requestId: parsed.data.requestId,
            ok: true,
            data: { status: 'pending', roomId: res.room.roomId, pendingId: res.pendingId },
          });
          emitRoomUpdate(res.room);
          return;
        }
        void socket.join(res.room.roomId);
        socketIdentity.set(socket.id, {
          roomId: res.room.roomId,
          seatId: res.seatId,
          generation: 1,
        });
        ack?.({
          requestId: parsed.data.requestId,
          ok: true,
          data: {
            status: 'approved',
            roomId: res.room.roomId,
            roomCode: res.room.roomCode,
            roomVersion: res.room.roomVersion,
            seatId: res.seatId,
            sessionToken: res.sessionToken,
          },
        });
        emitRoomUpdate(res.room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:approve', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomApproveRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const res = roomManager.approveJoiner({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          pendingId: parsed.data.pendingId,
          allow: parsed.data.allow,
        });
        if (res.approvedSeatId && res.socketId) {
          const targetSock = io.sockets.sockets.get(res.socketId);
          void targetSock?.join(res.room.roomId);
          socketIdentity.set(res.socketId, {
            roomId: res.room.roomId,
            seatId: res.approvedSeatId,
            generation: 1,
          });
          targetSock?.emit('room:approved', {
            roomId: res.room.roomId,
            roomCode: res.room.roomCode,
            seatId: res.approvedSeatId,
            sessionToken: res.sessionToken,
          });
        } else if (!parsed.data.allow && res.socketId) {
          io.to(res.socketId).emit('room:denied', { roomId: res.room.roomId });
        }
        ack?.({
          requestId: parsed.data.requestId,
          ok: true,
          data: { roomVersion: res.room.roomVersion },
        });
        emitRoomUpdate(res.room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('player:ready', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = PlayerReadyRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const room = roomManager.setReady({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          ready: parsed.data.ready,
        });
        ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: room.roomVersion } });
        emitRoomUpdate(room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:settings', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomSettingsUpdateRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const room = roomManager.updateSettings({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          settings: {
            maxPlayers: parsed.data.settings.maxPlayers,
            requireApproval: parsed.data.settings.requireApproval,
            lockOnStart: parsed.data.settings.lockOnStart,
            ...(parsed.data.settings.pin ? { pin: parsed.data.settings.pin } : {}),
            ...(parsed.data.settings.preset ? { preset: parsed.data.settings.preset } : {}),
            ...(parsed.data.settings.options ? { options: parsed.data.settings.options } : {}),
          },
        });
        ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: room.roomVersion } });
        emitRoomUpdate(room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:lock', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomLockRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const room = roomManager.setLocked({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          locked: parsed.data.locked,
        });
        ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: room.roomVersion } });
        emitRoomUpdate(room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:kick', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomKickRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const res = roomManager.kickSeat({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          targetSeatId: parsed.data.targetSeatId,
        });
        if (res.kickedSocketId) {
          socketIdentity.delete(res.kickedSocketId);
          io.to(res.kickedSocketId).emit('room:kicked', { roomId: res.room.roomId });
        }
        ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: res.room.roomVersion } });
        emitRoomUpdate(res.room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:transfer-host', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomTransferHostRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const room = roomManager.transferHost({
          roomId: parsed.data.roomId,
          actorSeatId: id.seatId,
          expectedRoomVersion: parsed.data.expectedRoomVersion,
          targetSeatId: parsed.data.targetSeatId,
        });
        ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: room.roomVersion } });
        emitRoomUpdate(room);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('room:leave', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = RoomLeaveRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      const existingRoom = roomManager.getRoom(parsed.data.roomId);
      const wasPlaying = existingRoom?.phase === 'playing';
      const activeMatchId = existingRoom?.activeMatchId ?? null;
      const leaverName = existingRoom?.seats.find((s) => s.seatId === id.seatId)?.nickname ?? 'Your opponent';

      socketIdentity.delete(socket.id);
      void socket.leave(parsed.data.roomId);
      const updated = roomManager.leaveRoom(parsed.data.roomId, id.seatId);

      if (updated && wasPlaying && updated.seats.length === 1) {
        const winner = updated.seats[0];
        if (winner) {
          const matchState = activeMatchId ? matchHost.getMatch(activeMatchId) : undefined;
          const now = Date.now();
          const finishPayload = {
            roomId: updated.roomId,
            matchId: activeMatchId ?? updated.roomId,
            finalVersion: matchState?.version ?? 0,
            reason: 'opponent_left',
            durationMs: matchState ? Math.max(0, now - matchState.startedAt) : 0,
            placements: [
              {
                seatId: winner.seatId,
                nickname: winner.nickname,
                place: 1,
              },
            ],
          };
          if (winner.socketId) {
            io.to(winner.socketId).emit('game:finish', finishPayload);
            io.to(winner.socketId).emit('room:closed', {
              roomId: updated.roomId,
              reason: 'opponent_left',
              winnerSeatId: winner.seatId,
              winnerNickname: winner.nickname,
              message: `${leaverName} left the match — you win! You have been signed out of the room.`,
            });
            socketIdentity.delete(winner.socketId);
            const winnerSock = io.sockets.sockets.get(winner.socketId);
            void winnerSock?.leave(updated.roomId);
          }
          if (activeMatchId) matchHost.deleteMatch(activeMatchId);
          roomManager.leaveRoom(updated.roomId, winner.seatId);
        }
      } else if (updated) {
        emitRoomUpdate(updated);
      }

      ack?.({ requestId: parsed.data.requestId, ok: true, data: { left: true } });
    });

    socket.on('player:reconnect', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = PlayerReconnectRequestSchema.safeParse(raw);
      if (!parsed.success || !parsed.data.token) {
        ack?.(failAck(reqId, new PlayCircleError('SESSION_EXPIRED')));
        return;
      }
      try {
        const res = roomManager.reconnectSeat({
          roomId: parsed.data.roomId,
          token: parsed.data.token,
          socketId: socket.id,
          confirmTakeover: parsed.data.confirmTakeover,
        });
        if (res.revokedSocketId && res.revokedSocketId !== socket.id) {
          socketIdentity.delete(res.revokedSocketId);
          io.to(res.revokedSocketId).emit('session:revoked', { roomId: res.room.roomId });
        }
        void socket.join(res.room.roomId);
        socketIdentity.set(socket.id, {
          roomId: res.room.roomId,
          seatId: res.seat.seatId,
          generation: res.seat.controllerGeneration,
        });
        ack?.({
          requestId: parsed.data.requestId,
          ok: true,
          data: {
            roomId: res.room.roomId,
            seatId: res.seat.seatId,
            controllerGeneration: res.seat.controllerGeneration,
            sessionToken: res.sessionToken,
          },
        });
        emitRoomUpdate(res.room);
        if (res.room.activeMatchId) {
          emitMatchState(res.room, res.room.activeMatchId);
        }
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('game:start', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = GameStartRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const room = roomManager.getRoom(parsed.data.roomId);
        if (!room) throw new PlayCircleError('ROOM_GONE');
        const actor = room.seats.find((s) => s.seatId === id.seatId);
        if (!actor?.isHost) throw new PlayCircleError('FORBIDDEN');
        if (room.seats.length < 2) throw new PlayCircleError('INVALID_ACTION', 'Need at least 2 players.');
        if (room.gameId === 'chess' && room.seats.length !== 2) {
          throw new PlayCircleError('INVALID_ACTION', 'Chess requires exactly 2 players.');
        }
        if (room.gameId === 'snakes-and-ladders' && room.seats.length > 4) {
          throw new PlayCircleError('INVALID_ACTION', 'Snakes and Ladders supports 2 to 4 players.');
        }
        if (room.gameId === 'ludo' && room.seats.length > 4) {
          throw new PlayCircleError('INVALID_ACTION', 'Ludo supports 2 to 4 players.');
        }
        if (room.seats.some((s) => !s.ready)) {
          throw new PlayCircleError('NOT_READY');
        }

        const matchId = `m-${generateOpaqueToken(8)}`;
        const players: PlayerSeat[] = room.seats.map((s) => ({
          seatId: s.seatId,
          guestId: s.guestId,
          nickname: s.nickname,
          avatar: s.avatar,
          isBot: s.isBot,
          connected: s.connected,
          ready: s.ready,
          isHost: s.isHost,
        }));

        matchHost.startMatch({
          matchId,
          gameId: room.gameId,
          players,
          ...(room.settings.options ? { options: room.settings.options } : {}),
          nowMs: Date.now(),
        });
        room.activeMatchId = matchId;
        room.phase = 'playing';
        if (room.settings.lockOnStart) room.locked = true;
        room.roomVersion += 1;
        for (const s of room.seats) s.ledger.clear();

        ack?.({
          requestId: parsed.data.requestId,
          ok: true,
          data: { matchId, roomVersion: room.roomVersion },
        });
        emitRoomUpdate(room);
        emitMatchState(room, matchId);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('game:action', async (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = GameActionRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      try {
        const auth = roomManager.verifyActionAuthority({
          roomId: parsed.data.roomId,
          seatId: id.seatId,
          generation: id.generation,
          actionId: parsed.data.actionId,
          actionSeq: parsed.data.actionSeq,
          type: parsed.data.type,
          payload: parsed.data.payload,
        });
        if (auth.kind === 'replay') {
          ack?.(auth.ackPayload);
          return;
        }
        const serverResolvedPrompt =
          parsed.data.type === 'CHOOSE_TYPE' || parsed.data.type === 'REPLACE_PROMPT'
            ? await matchHost.resolveTodPrompt(
                parsed.data.matchId,
                parsed.data.type,
                parsed.data.payload,
              )
            : null;
        const res = matchHost.applyAction(
          parsed.data.matchId,
          id.seatId,
          parsed.data.type,
          parsed.data.payload,
          Date.now(),
          serverResolvedPrompt,
        );
        if (!res.ok) {
          ack?.(failAck(parsed.data.requestId, new PlayCircleError(res.code as never, res.message)));
          return;
        }
        const ackPayload = {
          requestId: parsed.data.requestId,
          ok: true,
          data: {
            actionId: parsed.data.actionId,
            actionSeq: parsed.data.actionSeq,
            version: res.state.version,
          },
        };
        auth.seat.ledger.record({
          actionId: parsed.data.actionId,
          actionSeq: parsed.data.actionSeq,
          inputFingerprint: auth.fingerprint,
          committedVersion: res.state.version,
          ackPayload,
        });
        ack?.(ackPayload);
        emitMatchState(auth.room, parsed.data.matchId);
      } catch (err) {
        ack?.(failAck(parsed.data.requestId, err));
      }
    });

    socket.on('game:sync', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = GameSyncRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      const state = matchHost.getMatch(parsed.data.matchId);
      if (!state) {
        ack?.(failAck(parsed.data.requestId, new PlayCircleError('ROOM_GONE')));
        return;
      }
      const room = roomManager.getRoom(parsed.data.roomId);
      const seat = room?.seats.find((s) => s.seatId === id.seatId);
      ack?.({
        requestId: parsed.data.requestId,
        ok: true,
        data: {
          version: state.version,
          activeSeatId: state.activeSeatId,
          nextActionSeq: (seat?.ledger.getLastCommittedSeq() ?? 0) + 1,
          serverNow: Date.now(),
          view: matchHost.getPlayerView(state, id.seatId),
        },
      });
    });

    socket.on('game:rematch', (raw, ack?: (res: unknown) => void) => {
      const reqId = typeof raw?.requestId === 'string' ? raw.requestId : 'unknown';
      const parsed = GameRematchRequestSchema.safeParse(raw);
      const id = socketIdentity.get(socket.id);
      if (!parsed.success || !id) {
        ack?.(failAck(reqId, new PlayCircleError('ACCESS_DENIED')));
        return;
      }
      const room = roomManager.getRoom(parsed.data.roomId);
      if (!room) {
        ack?.(failAck(parsed.data.requestId, new PlayCircleError('ROOM_GONE')));
        return;
      }
      room.phase = 'lobby';
      room.activeMatchId = null;
      room.finishedAt = null;
      room.locked = false;
      for (const s of room.seats) {
        s.ready = false;
        s.ledger.clear();
      }
      room.roomVersion += 1;
      ack?.({ requestId: parsed.data.requestId, ok: true, data: { roomVersion: room.roomVersion } });
      emitRoomUpdate(room);
    });

    socket.on('disconnect', () => {
      const id = socketIdentity.get(socket.id);
      socketIdentity.delete(socket.id);
      if (!id) return;
      const room = roomManager.markDisconnected(id.roomId, id.seatId, Date.now());
      if (room) emitRoomUpdate(room);
    });
  });

  await app.listen({ host, port });

  return {
    app,
    io,
    host,
    port,
    close: async () => {
      clearInterval(housekeepingTimer);
      await io.close();
      await app.close();
    },
  };
}

// Direct CLI entrypoint
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const srv = await createPlayCircleServer({
    host: process.env.HOST ?? '0.0.0.0',
    port: Number(process.env.PORT ?? 3001),
    mode: 'online',
  });
  console.log(`PlayCircle server listening on http://${srv.host}:${srv.port}`);
  const shutdown = async () => {
    await srv.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}
