import {
  PlayCircleError,
  generateOpaqueToken,
  generateRoomCode,
  type AvatarId,
  type GameModeId,
  type GamePhase,
  type RandomSource,
  createSecureRandomSource,
} from '@playcircle/core';
import type { RoomUpdatePayload } from '@playcircle/protocol';
import {
  BoundedActionLedger,
  DISCONNECTED_MATCH_EXPIRY_MS,
  EMPTY_LOBBY_EXPIRY_MS,
  HOST_TRANSFER_DELAY_MS,
  RECONNECT_GRACE_MS,
  RESULTS_IDLE_EXPIRY_MS,
  fingerprintAction,
  hashCredential,
  issueSessionRecord,
  verifySessionSecret,
  type SessionRecord,
} from './session.js';

export interface RoomSettings {
  maxPlayers: number;
  requireApproval: boolean;
  lockOnStart: boolean;
  pinHash?: string;
  preset?: string;
  options?: Record<string, boolean | number | string>;
}

export interface ManagedSeat {
  readonly seatId: string;
  readonly guestId: string;
  nickname: string;
  avatar: AvatarId;
  connected: boolean;
  ready: boolean;
  isHost: boolean;
  isBot: boolean;
  botDifficulty?: 'easy' | 'medium' | 'hard';
  disconnectedAt: number | null;
  controllerGeneration: number;
  socketId: string | null;
  session: SessionRecord | null;
  readonly ledger: BoundedActionLedger;
}

export interface PendingJoiner {
  readonly pendingId: string;
  readonly guestId: string;
  readonly nickname: string;
  readonly avatar: AvatarId;
  readonly socketId: string | null;
  readonly requestedAt: number;
}

export interface ManagedRoom {
  readonly roomId: string;
  readonly roomCode: string;
  readonly gameId: GameModeId;
  roomVersion: number;
  phase: GamePhase;
  locked: boolean;
  settings: RoomSettings;
  readonly seats: ManagedSeat[];
  readonly pendingJoiners: PendingJoiner[];
  readonly lobbyRequestCache: Map<string, unknown>;
  activeMatchId: string | null;
  createdAt: number;
  lastActivityAt: number;
  finishedAt: number | null;
  allDisconnectedAt: number | null;
  hostDisconnectedAt: number | null;
}

export interface CreateRoomInput {
  requestId: string;
  gameId: GameModeId;
  nickname: string;
  avatar: AvatarId;
  socketId: string | null;
  settings: {
    maxPlayers: number;
    requireApproval: boolean;
    lockOnStart: boolean;
    pin?: string;
    preset?: string;
    options?: Record<string, boolean | number | string>;
  };
  nowMs?: number;
}

export class RoomManager {
  private readonly roomsById = new Map<string, ManagedRoom>();
  private readonly roomIdByCode = new Map<string, string>();
  private readonly maxRooms: number;
  private readonly rng: RandomSource;

  constructor(options: { maxRooms?: number; rng?: RandomSource } = {}) {
    this.maxRooms = options.maxRooms ?? 100;
    this.rng = options.rng ?? createSecureRandomSource();
  }

  getRoomCount(): number {
    return this.roomsById.size;
  }

  getRoom(roomId: string): ManagedRoom | undefined {
    return this.roomsById.get(roomId);
  }

  getRoomByCode(roomCode: string): ManagedRoom | undefined {
    const id = this.roomIdByCode.get(roomCode.trim().toUpperCase());
    return id ? this.roomsById.get(id) : undefined;
  }

  private allocateRoomCode(): string {
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const code = generateRoomCode(6, this.rng);
      if (!this.roomIdByCode.has(code)) return code;
    }
    throw new PlayCircleError('CAPACITY', 'Could not allocate a unique room code.');
  }

  private findSeat(room: ManagedRoom, seatId: string): ManagedSeat | undefined {
    return room.seats.find((s) => s.seatId === seatId);
  }

  private requireHost(room: ManagedRoom, actorSeatId: string): ManagedSeat {
    const seat = this.findSeat(room, actorSeatId);
    if (!seat || !seat.isHost) {
      throw new PlayCircleError('FORBIDDEN', 'Only the current room host can perform this action.');
    }
    return seat;
  }

  createRoom(input: CreateRoomInput): {
    room: ManagedRoom;
    seatId: string;
    sessionToken: string;
    duplicate: boolean;
  } {
    const nowMs = input.nowMs ?? Date.now();
    // Deduplicate lobby creation by requestId within existing rooms
    for (const existing of this.roomsById.values()) {
      const cached = existing.lobbyRequestCache.get(input.requestId) as
        | { seatId: string; sessionToken: string }
        | undefined;
      if (cached) {
        return { room: existing, ...cached, duplicate: true };
      }
    }

    if (this.roomsById.size >= this.maxRooms) {
      throw new PlayCircleError('CAPACITY');
    }

    const roomId = `r-${generateOpaqueToken(8)}`;
    const roomCode = this.allocateRoomCode();
    const seatId = `s-${generateOpaqueToken(6)}`;
    const guestId = `g-${generateOpaqueToken(6)}`;

    const issued = issueSessionRecord({
      roomId,
      seatId,
      controllerGeneration: 1,
      nowMs,
    });

    const hostSeat: ManagedSeat = {
      seatId,
      guestId,
      nickname: input.nickname.trim(),
      avatar: input.avatar,
      connected: true,
      ready: false,
      isHost: true,
      isBot: false,
      disconnectedAt: null,
      controllerGeneration: 1,
      socketId: input.socketId,
      session: issued.record,
      ledger: new BoundedActionLedger(),
    };

    const settings: RoomSettings = {
      maxPlayers: input.settings.maxPlayers,
      requireApproval: input.settings.requireApproval,
      lockOnStart: input.settings.lockOnStart,
      ...(input.settings.pin ? { pinHash: hashCredential(input.settings.pin) } : {}),
      ...(input.settings.preset ? { preset: input.settings.preset } : {}),
      ...(input.settings.options ? { options: { ...input.settings.options } } : {}),
    };

    const room: ManagedRoom = {
      roomId,
      roomCode,
      gameId: input.gameId,
      roomVersion: 1,
      phase: 'lobby',
      locked: false,
      settings,
      seats: [hostSeat],
      pendingJoiners: [],
      lobbyRequestCache: new Map([[input.requestId, { seatId, sessionToken: issued.rawSecret }]]),
      activeMatchId: null,
      createdAt: nowMs,
      lastActivityAt: nowMs,
      finishedAt: null,
      allDisconnectedAt: null,
      hostDisconnectedAt: null,
    };

    this.roomsById.set(roomId, room);
    this.roomIdByCode.set(roomCode, roomId);
    return { room, seatId, sessionToken: issued.rawSecret, duplicate: false };
  }

  requestJoin(params: {
    roomCode: string;
    nickname: string;
    avatar: AvatarId;
    pin?: string;
    socketId: string | null;
    nowMs?: number;
  }):
    | { status: 'approved'; room: ManagedRoom; seatId: string; sessionToken: string }
    | { status: 'pending'; room: ManagedRoom; pendingId: string } {
    const nowMs = params.nowMs ?? Date.now();
    const room = this.getRoomByCode(params.roomCode);
    if (!room) {
      throw new PlayCircleError('ROOM_NOT_FOUND');
    }
    if (room.locked || room.phase === 'playing') {
      throw new PlayCircleError('ROOM_LOCKED');
    }
    if (room.seats.length >= room.settings.maxPlayers) {
      throw new PlayCircleError('ROOM_FULL');
    }
    if (room.settings.pinHash) {
      if (!params.pin || hashCredential(params.pin) !== room.settings.pinHash) {
        throw new PlayCircleError('JOIN_DENIED');
      }
    }

    room.lastActivityAt = nowMs;

    if (room.settings.requireApproval) {
      const pendingId = `p-${generateOpaqueToken(6)}`;
      room.pendingJoiners.push({
        pendingId,
        guestId: `g-${generateOpaqueToken(6)}`,
        nickname: params.nickname.trim(),
        avatar: params.avatar,
        socketId: params.socketId,
        requestedAt: nowMs,
      });
      room.roomVersion += 1;
      return { status: 'pending', room, pendingId };
    }

    const seatId = `s-${generateOpaqueToken(6)}`;
    const issued = issueSessionRecord({
      roomId: room.roomId,
      seatId,
      controllerGeneration: 1,
      nowMs,
    });

    room.seats.push({
      seatId,
      guestId: `g-${generateOpaqueToken(6)}`,
      nickname: params.nickname.trim(),
      avatar: params.avatar,
      connected: true,
      ready: false,
      isHost: false,
      isBot: false,
      disconnectedAt: null,
      controllerGeneration: 1,
      socketId: params.socketId,
      session: issued.record,
      ledger: new BoundedActionLedger(),
    });
    room.roomVersion += 1;
    return { status: 'approved', room, seatId, sessionToken: issued.rawSecret };
  }

  approveJoiner(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    pendingId: string;
    allow: boolean;
    nowMs?: number;
  }): { room: ManagedRoom; approvedSeatId?: string; sessionToken?: string; socketId: string | null } {
    const nowMs = params.nowMs ?? Date.now();
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    this.requireHost(room, params.actorSeatId);
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }

    const idx = room.pendingJoiners.findIndex((p) => p.pendingId === params.pendingId);
    if (idx === -1) throw new PlayCircleError('INVALID_INPUT', 'Pending join request not found.');
    const [pending] = room.pendingJoiners.splice(idx, 1);
    if (!pending) throw new PlayCircleError('INVALID_INPUT');

    room.lastActivityAt = nowMs;

    if (!params.allow) {
      room.roomVersion += 1;
      return { room, socketId: pending.socketId };
    }

    if (room.seats.length >= room.settings.maxPlayers) {
      room.roomVersion += 1;
      throw new PlayCircleError('ROOM_FULL');
    }

    const seatId = `s-${generateOpaqueToken(6)}`;
    const issued = issueSessionRecord({
      roomId: room.roomId,
      seatId,
      controllerGeneration: 1,
      nowMs,
    });

    room.seats.push({
      seatId,
      guestId: pending.guestId,
      nickname: pending.nickname,
      avatar: pending.avatar,
      connected: true,
      ready: false,
      isHost: false,
      isBot: false,
      disconnectedAt: null,
      controllerGeneration: 1,
      socketId: pending.socketId,
      session: issued.record,
      ledger: new BoundedActionLedger(),
    });
    room.roomVersion += 1;

    return { room, approvedSeatId: seatId, sessionToken: issued.rawSecret, socketId: pending.socketId };
  }

  setReady(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    ready: boolean;
    nowMs?: number;
  }): ManagedRoom {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    const seat = this.findSeat(room, params.actorSeatId);
    if (!seat) throw new PlayCircleError('ACCESS_DENIED');
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }
    if (room.phase !== 'lobby') {
      throw new PlayCircleError('INVALID_ACTION', 'Readiness can only be changed in the lobby.');
    }
    seat.ready = params.ready;
    room.roomVersion += 1;
    room.lastActivityAt = params.nowMs ?? Date.now();
    return room;
  }

  updateSettings(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    settings: CreateRoomInput['settings'];
    nowMs?: number;
  }): ManagedRoom {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    this.requireHost(room, params.actorSeatId);
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }
    if (room.phase !== 'lobby') {
      throw new PlayCircleError('INVALID_ACTION', 'Rules cannot be changed during an active match.');
    }
    if (params.settings.maxPlayers < room.seats.length) {
      throw new PlayCircleError('INVALID_INPUT', 'maxPlayers cannot be lower than seated players.');
    }

    room.settings = {
      maxPlayers: params.settings.maxPlayers,
      requireApproval: params.settings.requireApproval,
      lockOnStart: params.settings.lockOnStart,
      ...(params.settings.pin ? { pinHash: hashCredential(params.settings.pin) } : {}),
      ...(params.settings.preset ? { preset: params.settings.preset } : {}),
      ...(params.settings.options ? { options: { ...params.settings.options } } : {}),
    };
    // Clear readiness whenever rules change
    for (const s of room.seats) {
      s.ready = false;
    }
    room.roomVersion += 1;
    room.lastActivityAt = params.nowMs ?? Date.now();
    return room;
  }

  setLocked(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    locked: boolean;
    nowMs?: number;
  }): ManagedRoom {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    this.requireHost(room, params.actorSeatId);
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }
    room.locked = params.locked;
    room.roomVersion += 1;
    room.lastActivityAt = params.nowMs ?? Date.now();
    return room;
  }

  kickSeat(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    targetSeatId: string;
    nowMs?: number;
  }): { room: ManagedRoom; kickedSocketId: string | null } {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    this.requireHost(room, params.actorSeatId);
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }
    if (params.actorSeatId === params.targetSeatId) {
      throw new PlayCircleError('INVALID_ACTION', 'Host cannot kick themselves.');
    }
    const idx = room.seats.findIndex((s) => s.seatId === params.targetSeatId);
    if (idx === -1) throw new PlayCircleError('INVALID_INPUT', 'Target seat not found.');
    const [removed] = room.seats.splice(idx, 1);
    if (removed?.session) {
      removed.session.revoked = true;
    }
    room.roomVersion += 1;
    room.lastActivityAt = params.nowMs ?? Date.now();
    return { room, kickedSocketId: removed?.socketId ?? null };
  }

  transferHost(params: {
    roomId: string;
    actorSeatId: string;
    expectedRoomVersion: number;
    targetSeatId: string;
    nowMs?: number;
  }): ManagedRoom {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    const actor = this.requireHost(room, params.actorSeatId);
    if (params.expectedRoomVersion !== room.roomVersion) {
      throw new PlayCircleError('STALE_STATE', undefined, room.roomVersion);
    }
    const target = this.findSeat(room, params.targetSeatId);
    if (!target || target.isBot || !target.connected) {
      throw new PlayCircleError('INVALID_ACTION', 'Target seat is not an eligible connected player.');
    }
    actor.isHost = false;
    target.isHost = true;
    room.hostDisconnectedAt = null;
    room.roomVersion += 1;
    room.lastActivityAt = params.nowMs ?? Date.now();
    return room;
  }

  leaveRoom(roomId: string, seatId: string, nowMs: number = Date.now()): ManagedRoom | null {
    const room = this.roomsById.get(roomId);
    if (!room) return null;
    const idx = room.seats.findIndex((s) => s.seatId === seatId);
    if (idx === -1) return room;
    const [removed] = room.seats.splice(idx, 1);
    if (removed?.session) {
      removed.session.revoked = true;
    }

    if (room.seats.length === 0) {
      this.destroyRoom(roomId);
      return null;
    }

    if (removed?.isHost) {
      const nextHost = room.seats.find((s) => !s.isBot && s.connected) ?? room.seats[0];
      if (nextHost) {
        nextHost.isHost = true;
      }
      room.hostDisconnectedAt = null;
    }

    room.roomVersion += 1;
    room.lastActivityAt = nowMs;
    return room;
  }

  markDisconnected(roomId: string, seatId: string, nowMs: number = Date.now()): ManagedRoom | null {
    const room = this.roomsById.get(roomId);
    if (!room) return null;
    const seat = this.findSeat(room, seatId);
    if (!seat) return room;

    seat.connected = false;
    seat.socketId = null;
    seat.disconnectedAt = nowMs;
    if (seat.isHost) {
      room.hostDisconnectedAt = nowMs;
    }
    if (room.seats.every((s) => !s.connected || s.isBot)) {
      room.allDisconnectedAt = nowMs;
    }
    room.roomVersion += 1;
    return room;
  }

  reconnectSeat(params: {
    roomId: string;
    token: string;
    socketId: string | null;
    confirmTakeover: boolean;
    nowMs?: number;
  }): { room: ManagedRoom; seat: ManagedSeat; sessionToken: string; revokedSocketId: string | null } {
    const nowMs = params.nowMs ?? Date.now();
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');

    const seat = room.seats.find((s) => {
      if (!s.session) return false;
      return verifySessionSecret(s.session, params.token, nowMs).ok;
    });

    if (!seat || !seat.session) {
      throw new PlayCircleError('SESSION_EXPIRED');
    }

    if (seat.disconnectedAt !== null && nowMs - seat.disconnectedAt > RECONNECT_GRACE_MS) {
      seat.session.revoked = true;
      throw new PlayCircleError('SESSION_EXPIRED', 'Reconnect grace window (120s) has expired.');
    }

    if (seat.connected && seat.socketId !== null && seat.socketId !== params.socketId && !params.confirmTakeover) {
      throw new PlayCircleError('SEAT_ACTIVE');
    }

    const revokedSocketId = seat.socketId;
    seat.session.revoked = true;
    seat.controllerGeneration += 1;

    const issued = issueSessionRecord({
      roomId: room.roomId,
      seatId: seat.seatId,
      controllerGeneration: seat.controllerGeneration,
      nowMs,
    });
    // Preserve original absolute session expiration (refresh never extends 12h limit)
    const preservedExpiry = seat.session.expiresAt;
    seat.session = {
      ...issued.record,
      expiresAt: Math.min(issued.record.expiresAt, preservedExpiry),
    };
    seat.connected = true;
    seat.socketId = params.socketId;
    seat.disconnectedAt = null;
    room.allDisconnectedAt = null;
    if (seat.isHost) {
      room.hostDisconnectedAt = null;
    }
    room.roomVersion += 1;
    room.lastActivityAt = nowMs;

    return { room, seat, sessionToken: issued.rawSecret, revokedSocketId };
  }

  verifyActionAuthority(params: {
    roomId: string;
    seatId: string;
    generation: number;
    actionId: string;
    actionSeq: number;
    type: string;
    payload: unknown;
  }):
    | { kind: 'proceed'; seat: ManagedSeat; room: ManagedRoom; fingerprint: string }
    | { kind: 'replay'; ackPayload: unknown } {
    const room = this.roomsById.get(params.roomId);
    if (!room) throw new PlayCircleError('ROOM_GONE');
    const seat = this.findSeat(room, params.seatId);
    if (!seat) throw new PlayCircleError('ACCESS_DENIED');
    if (seat.controllerGeneration !== params.generation) {
      throw new PlayCircleError('SESSION_EXPIRED', 'Stale tab controller generation.');
    }

    const fingerprint = fingerprintAction(params.type, params.payload);
    const check = seat.ledger.lookupBySeq(params.actionSeq, fingerprint);

    if (check.kind === 'replay') {
      return { kind: 'replay', ackPayload: check.entry.ackPayload };
    }
    if (check.kind === 'conflict') {
      throw new PlayCircleError('ACTION_CONFLICT');
    }
    if (check.kind === 'evicted') {
      throw new PlayCircleError('SYNC_REQUIRED');
    }
    if (check.kind === 'gap') {
      throw new PlayCircleError('STALE_STATE', 'Out-of-sequence action; sync required.');
    }

    return { kind: 'proceed', seat, room, fingerprint };
  }

  runHousekeeping(nowMs: number = Date.now()): {
    destroyedRooms: string[];
    transferredHosts: Array<{ roomId: string; newHostSeatId: string }>;
  } {
    const destroyedRooms: string[] = [];
    const transferredHosts: Array<{ roomId: string; newHostSeatId: string }> = [];

    for (const [roomId, room] of this.roomsById.entries()) {
      // Host transfer after 30 seconds disconnected
      if (
        room.hostDisconnectedAt !== null &&
        nowMs - room.hostDisconnectedAt >= HOST_TRANSFER_DELAY_MS
      ) {
        const eligible = room.seats.find((s) => !s.isHost && !s.isBot && s.connected);
        if (eligible) {
          for (const s of room.seats) s.isHost = false;
          eligible.isHost = true;
          room.hostDisconnectedAt = null;
          room.roomVersion += 1;
          transferredHosts.push({ roomId, newHostSeatId: eligible.seatId });
        }
      }

      const emptyLobbyExpired =
        room.phase === 'lobby' &&
        room.seats.every((s) => !s.connected) &&
        nowMs - room.lastActivityAt >= EMPTY_LOBBY_EXPIRY_MS;

      const abandonedMatchExpired =
        room.phase === 'playing' &&
        room.allDisconnectedAt !== null &&
        nowMs - room.allDisconnectedAt >= DISCONNECTED_MATCH_EXPIRY_MS;

      const finishedExpired =
        room.phase === 'finished' &&
        room.finishedAt !== null &&
        nowMs - room.finishedAt >= RESULTS_IDLE_EXPIRY_MS;

      if (emptyLobbyExpired || abandonedMatchExpired || finishedExpired) {
        this.destroyRoom(roomId);
        destroyedRooms.push(roomId);
      }
    }

    return { destroyedRooms, transferredHosts };
  }

  destroyRoom(roomId: string): void {
    const room = this.roomsById.get(roomId);
    if (!room) return;
    for (const s of room.seats) {
      if (s.session) s.session.revoked = true;
      s.ledger.clear();
    }
    this.roomIdByCode.delete(room.roomCode);
    this.roomsById.delete(roomId);
  }

  toPublicUpdate(room: ManagedRoom, forHost: boolean): RoomUpdatePayload {
    const hostSeat = room.seats.find((s) => s.isHost);
    return {
      roomId: room.roomId,
      roomCode: room.roomCode,
      roomVersion: room.roomVersion,
      gameId: room.gameId,
      phase: room.phase,
      locked: room.locked,
      hostSeatId: hostSeat?.seatId ?? null,
      seats: room.seats.map((s) => ({
        seatId: s.seatId,
        nickname: s.nickname,
        avatar: s.avatar,
        connected: s.connected,
        ready: s.ready,
        isHost: s.isHost,
        isBot: s.isBot,
        disconnectedAt: s.disconnectedAt,
      })),
      settings: {
        maxPlayers: room.settings.maxPlayers,
        requireApproval: room.settings.requireApproval,
        lockOnStart: room.settings.lockOnStart,
        hasPin: Boolean(room.settings.pinHash),
        ...(room.settings.preset ? { preset: room.settings.preset } : {}),
        ...(room.settings.options ? { options: room.settings.options } : {}),
      },
      ...(forHost
        ? {
            pendingJoiners: room.pendingJoiners.map((p) => ({
              pendingId: p.pendingId,
              nickname: p.nickname,
              avatar: p.avatar,
              requestedAt: p.requestedAt,
            })),
          }
        : {}),
      activeMatchId: room.activeMatchId,
    };
  }
}
