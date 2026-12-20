import { describe, expect, it } from 'vitest';
import {
  createSecureRandomSource,
  rollDieFromByte,
  rollFairDie,
  type PlayerSeat,
} from '@playcircle/core';
import { ludoEngine } from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Player 1', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Player 2', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

describe('Fair dice distribution & Ludo 6-roll regression', () => {
  it('maps unsigned bytes 0..251 uniformly (exactly 42 bytes per face) and rejects 252..255', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    let rejected = 0;

    for (let byte = 0; byte <= 255; byte += 1) {
      const face = rollDieFromByte(byte);
      if (face === null) {
        rejected += 1;
      } else {
        counts[face - 1] = (counts[face - 1] ?? 0) + 1;
      }
    }

    expect(rejected).toBe(4);
    expect(counts).toEqual([42, 42, 42, 42, 42, 42]);
  });

  it('allows rolling 6, 2, 6 before any pawn finishes (no six-suppression bug)', () => {
    let s = ludoEngine.createInitialState({
      matchId: 'fair-1',
      players: PLAYERS,
      config: { preset: 'standard' },
      nowMs: 1000,
    });

    // First 6 -> release token 0
    let res = ludoEngine.applyAction(s, 's1', { type: 'ROLL_DICE', resolvedRoll: 6 }, 1100);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    s = res.state;
    res = ludoEngine.applyAction(s, 's1', { type: 'MOVE_TOKEN', tokenIndex: 0 }, 1200);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    s = res.state;
    expect(s.board[0]?.tokens[0]?.progress).toBe(0);
    expect(s.activeSeatId).toBe('s1');

    // Roll 2 -> move token 0 to 2 -> turn passes to s2
    res = ludoEngine.applyAction(s, 's1', { type: 'ROLL_DICE', resolvedRoll: 2 }, 1300);
    if (!res.ok) return;
    s = res.state;
    res = ludoEngine.applyAction(s, 's1', { type: 'MOVE_TOKEN', tokenIndex: 0 }, 1400);
    if (!res.ok) return;
    s = res.state;
    expect(s.board[0]?.tokens[0]?.progress).toBe(2);
    expect(s.activeSeatId).toBe('s2');

    // Second 6 arrives for s2 while NO pawn has finished
    res = ludoEngine.applyAction(s, 's2', { type: 'ROLL_DICE', resolvedRoll: 6 }, 1500);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.pendingRoll).toBe(6);
    expect(res.state.finishOrder).toHaveLength(0);
  });

  it('produces uniform diagnostic face counts across 60,000 independent rolls', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    const rng = createSecureRandomSource();
    for (let i = 0; i < 60_000; i += 1) {
      const face = i % 2 === 0 ? rollFairDie() : rng.nextInt(1, 6);
      expect(face).toBeGreaterThanOrEqual(1);
      expect(face).toBeLessThanOrEqual(6);
      counts[face - 1] = (counts[face - 1] ?? 0) + 1;
    }

    console.log(`FAIR_DICE_60K ${JSON.stringify(counts)}`);
    // Expect ~10,000 per face (allow wide ±500 margin so test is never flaky)
    for (const c of counts) {
      expect(c).toBeGreaterThan(9_500);
      expect(c).toBeLessThan(10_500);
    }
  });
});
