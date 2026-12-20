import { io, type Socket } from 'socket.io-client';
import { PROTOCOL_VERSION, type AvatarId, type GameModeId } from '@playcircle/core';
import type { GameFinishPush, GameStatePush, RoomUpdatePayload } from '@playcircle/protocol';

export interface AckResult<T = unknown> {
  readonly ok: boolean;
  readonly requestId: string;
  readonly data?: T;
  readonly code?: string;
  readonly message?: string;
  readonly retryable?: boolean;
}

function makeRequestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export class RoomSocketClient {
  private socket: Socket | null = null;
  private actionSeq = 0;

  connect(serverUrl: string): Socket {
    if (this.socket) {
      this.socket.disconnect();
    }
    this.socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 5,
    });
    return this.socket;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.actionSeq = 0;
  }

  private emitWithAck<T>(event: string, payload: Record<string, unknown>): Promise<AckResult<T>> {
    return new Promise((resolve) => {
      if (!this.socket) {
        resolve({ ok: false, requestId: 'none', code: 'DISCONNECTED', message: 'Not connected.' });
        return;
      }
      const requestId = makeRequestId();
      this.socket.emit(
        event,
        { requestId, protocolVersion: PROTOCOL_VERSION, ...payload },
        (res: AckResult<T>) => {
          resolve(res);
        },
      );
    });
  }

  onRoomUpdate(handler: (update: RoomUpdatePayload) => void): () => void {
    const s = this.socket;
    if (!s) return () => {};
    s.on('room:update', handler);
    return () => {
      s.off('room:update', handler);
    };
  }

  onGameState(handler: (state: GameStatePush) => void): () => void {
    const s = this.socket;
    if (!s) return () => {};
    s.on('game:state', handler);
    return () => {
      s.off('game:state', handler);
    };
  }

  onGameFinish(handler: (finish: GameFinishPush) => void): () => void {
    const s = this.socket;
    if (!s) return () => {};
    s.on('game:finish', handler);
    return () => {
      s.off('game:finish', handler);
    };
  }

  onRoomClosed(
    handler: (payload: {
      roomId: string;
      reason: string;
      winnerSeatId: string;
      winnerNickname: string;
      message: string;
    }) => void,
  ): () => void {
    const s = this.socket;
    if (!s) return () => {};
    s.on('room:closed', handler);
    return () => {
      s.off('room:closed', handler);
    };
  }

  createRoom(params: {
    gameId: GameModeId;
    nickname: string;
    avatar: AvatarId;
    maxPlayers: number;
    requireApproval: boolean;
    lockOnStart: boolean;
    pin?: string;
    options?: Record<string, boolean | number | string>;
  }) {
    return this.emitWithAck<{
      roomId: string;
      roomCode: string;
      roomVersion: number;
      seatId: string;
      sessionToken: string;
    }>('room:create', {
      gameId: params.gameId,
      nickname: params.nickname,
      avatar: params.avatar,
      settings: {
        maxPlayers: params.maxPlayers,
        requireApproval: params.requireApproval,
        lockOnStart: params.lockOnStart,
        ...(params.pin ? { pin: params.pin } : {}),
        ...(params.options ? { options: params.options } : {}),
      },
    });
  }

  joinRoom(params: {
    roomCode: string;
    nickname: string;
    avatar: AvatarId;
    pin?: string;
  }) {
    return this.emitWithAck<{
      status: 'approved' | 'pending';
      roomId: string;
      roomCode?: string;
      roomVersion?: number;
      seatId?: string;
      sessionToken?: string;
      pendingId?: string;
    }>('room:join', {
      roomCode: params.roomCode,
      buildId: '1.0.0',
      nickname: params.nickname,
      avatar: params.avatar,
      ...(params.pin ? { pin: params.pin } : {}),
    });
  }

  setReady(roomId: string, expectedRoomVersion: number, ready: boolean) {
    return this.emitWithAck<{ roomVersion: number }>('player:ready', {
      roomId,
      expectedRoomVersion,
      ready,
    });
  }

  approveJoiner(roomId: string, expectedRoomVersion: number, pendingId: string, allow: boolean) {
    return this.emitWithAck<{ roomVersion: number }>('room:approve', {
      roomId,
      expectedRoomVersion,
      pendingId,
      allow,
    });
  }

  setLocked(roomId: string, expectedRoomVersion: number, locked: boolean) {
    return this.emitWithAck<{ roomVersion: number }>('room:lock', {
      roomId,
      expectedRoomVersion,
      locked,
    });
  }

  startGame(roomId: string, expectedRoomVersion: number) {
    this.actionSeq = 0;
    return this.emitWithAck<{ matchId: string; roomVersion: number }>('game:start', {
      roomId,
      expectedRoomVersion,
    });
  }

  async sendAction(
    roomId: string,
    matchId: string,
    expectedVersion: number,
    type: string,
    payload: Record<string, unknown> = {},
  ) {
    this.actionSeq += 1;
    const actionSeq = this.actionSeq;
    const actionId = `act-${Date.now().toString(36)}-${actionSeq}`;
    const res = await this.emitWithAck<{ actionId: string; actionSeq: number; version: number }>(
      'game:action',
      { actionId, roomId, matchId, expectedVersion, actionSeq, type, payload },
    );
    // If the server rejected the action without committing it to the ledger,
    // roll back actionSeq so subsequent valid turns never get stuck on STALE_STATE.
    if (!res.ok && res.code !== 'DISCONNECTED' && res.code !== 'ACTION_CONFLICT' && this.actionSeq === actionSeq) {
      this.actionSeq = Math.max(0, this.actionSeq - 1);
    }
    return res;
  }

  async syncGame(roomId: string, matchId: string) {
    const res = await this.emitWithAck<{
      version: number;
      nextActionSeq: number;
      serverNow: number;
      view: unknown;
    }>('game:sync', { roomId, matchId });
    if (res.ok && res.data && typeof res.data.nextActionSeq === 'number') {
      this.actionSeq = Math.max(0, res.data.nextActionSeq - 1);
    }
    return res;
  }

  rematch(roomId: string, matchId: string) {
    this.actionSeq = 0;
    return this.emitWithAck<{ roomVersion: number }>('game:rematch', { roomId, matchId });
  }

  leaveRoom(roomId: string) {
    return this.emitWithAck<{ left: boolean }>('room:leave', { roomId });
  }
}
