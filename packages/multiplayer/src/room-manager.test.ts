import { describe, expect, it } from 'vitest';
import {
  BoundedActionLedger,
  HOST_TRANSFER_DELAY_MS,
  RECONNECT_GRACE_MS,
  RoomManager,
  fingerprintAction,
} from './index.js';

describe('@playcircle/multiplayer', () => {
  it('supports room creation deduplication, approval, lock, and readiness reset on rule edit', () => {
    const manager = new RoomManager();
    const created = manager.createRoom({
      requestId: 'req-create-1',
      gameId: 'snakes-and-ladders',
      nickname: 'Deepak',
      avatar: 'circle',
      socketId: 'sock-1',
      settings: { maxPlayers: 4, requireApproval: true, lockOnStart: true },
      nowMs: 1000,
    });

    // Duplicate create returns same room
    const dup = manager.createRoom({
      requestId: 'req-create-1',
      gameId: 'snakes-and-ladders',
      nickname: 'Deepak',
      avatar: 'circle',
      socketId: 'sock-1',
      settings: { maxPlayers: 4, requireApproval: true, lockOnStart: true },
      nowMs: 1001,
    });
    expect(dup.duplicate).toBe(true);
    expect(dup.room.roomId).toBe(created.room.roomId);
    expect(manager.getRoomCount()).toBe(1);

    // Join enters pending queue
    const pending = manager.requestJoin({
      roomCode: created.room.roomCode,
      nickname: 'Priya',
      avatar: 'triangle',
      socketId: 'sock-2',
      nowMs: 1100,
    });
    expect(pending.status).toBe('pending');
    if (pending.status !== 'pending') return;

    // Non-host cannot approve (tested once Priya isn't seated)
    expect(() =>
      manager.approveJoiner({
        roomId: created.room.roomId,
        actorSeatId: 'not-host',
        expectedRoomVersion: created.room.roomVersion,
        pendingId: pending.pendingId,
        allow: true,
      }),
    ).toThrow(/host/i);

    const approved = manager.approveJoiner({
      roomId: created.room.roomId,
      actorSeatId: created.seatId,
      expectedRoomVersion: created.room.roomVersion,
      pendingId: pending.pendingId,
      allow: true,
      nowMs: 1200,
    });
    expect(approved.approvedSeatId).toBeDefined();

    // Ready then update settings -> resets readiness
    manager.setReady({
      roomId: created.room.roomId,
      actorSeatId: created.seatId,
      expectedRoomVersion: created.room.roomVersion,
      ready: true,
    });
    expect(created.room.seats[0]?.ready).toBe(true);

    manager.updateSettings({
      roomId: created.room.roomId,
      actorSeatId: created.seatId,
      expectedRoomVersion: created.room.roomVersion,
      settings: { maxPlayers: 4, requireApproval: false, lockOnStart: true },
    });
    expect(created.room.seats[0]?.ready).toBe(false);

    // Lock rejects new joins
    manager.setLocked({
      roomId: created.room.roomId,
      actorSeatId: created.seatId,
      expectedRoomVersion: created.room.roomVersion,
      locked: true,
    });
    expect(() =>
      manager.requestJoin({
        roomCode: created.room.roomCode,
        nickname: 'Rahul',
        avatar: 'star',
        socketId: 'sock-3',
      }),
    ).toThrow(/locked/i);
  });

  it('transfers host after 30s disconnected and rotates reconnect credentials without extending expiry', () => {
    const manager = new RoomManager();
    const created = manager.createRoom({
      requestId: 'r1',
      gameId: 'snakes-and-ladders',
      nickname: 'Deepak',
      avatar: 'circle',
      socketId: 's1',
      settings: { maxPlayers: 4, requireApproval: false, lockOnStart: false },
      nowMs: 1000,
    });
    const joined = manager.requestJoin({
      roomCode: created.room.roomCode,
      nickname: 'Rahul',
      avatar: 'diamond',
      socketId: 's2',
      nowMs: 1100,
    });
    expect(joined.status).toBe('approved');
    if (joined.status !== 'approved') return;

    const origExpiry = created.room.seats[0]?.session?.expiresAt;
    manager.markDisconnected(created.room.roomId, created.seatId, 2000);

    // Before 30s no transfer
    expect(manager.runHousekeeping(2000 + HOST_TRANSFER_DELAY_MS - 1).transferredHosts).toHaveLength(0);
    // At 30s host transfers to Rahul
    const hk = manager.runHousekeeping(2000 + HOST_TRANSFER_DELAY_MS);
    expect(hk.transferredHosts).toHaveLength(1);
    expect(hk.transferredHosts[0]?.newHostSeatId).toBe(joined.seatId);

    // Reconnect Deepak with original token -> rotates generation and keeps expiry
    const rec = manager.reconnectSeat({
      roomId: created.room.roomId,
      token: created.sessionToken,
      socketId: 's1-new',
      confirmTakeover: false,
      nowMs: 2000 + RECONNECT_GRACE_MS - 1000,
    });
    expect(rec.seat.controllerGeneration).toBe(2);
    expect(rec.seat.session?.expiresAt).toBe(origExpiry);

    // Old token is revoked
    expect(() =>
      manager.reconnectSeat({
        roomId: created.room.roomId,
        token: created.sessionToken,
        socketId: 's1-old',
        confirmTakeover: true,
        nowMs: 5000,
      }),
    ).toThrow(/expired/i);
  });

  it('bounds action idempotency ledger to 64 acknowledgements and rejects conflicts', () => {
    const ledger = new BoundedActionLedger(64);
    for (let i = 1; i <= 65; i += 1) {
      const fp = fingerprintAction('ROLL', { i });
      expect(ledger.lookupBySeq(i, fp).kind).toBe('new');
      ledger.record({
        actionId: `a-${i}`,
        actionSeq: i,
        inputFingerprint: fp,
        committedVersion: i,
        ackPayload: { ok: true, i },
      });
    }

    // Seq 1 was evicted after 65th entry
    expect(ledger.lookupBySeq(1, fingerprintAction('ROLL', { i: 1 })).kind).toBe('evicted');
    // Seq 65 replays identically
    expect(ledger.lookupBySeq(65, fingerprintAction('ROLL', { i: 65 })).kind).toBe('replay');
    // Changed payload at seq 65 is a conflict
    expect(ledger.lookupBySeq(65, fingerprintAction('ROLL', { i: 999 })).kind).toBe('conflict');
  });
});
