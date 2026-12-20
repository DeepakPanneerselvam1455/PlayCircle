import { describe, expect, it } from 'vitest';
import type { PlayerSeat } from '@playcircle/core';
import { ludoEngine } from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Rahul', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

describe('@playcircle/game-ludo', () => {
  it('releases token on 6, cancels ONLY the third consecutive six, and passes turn', () => {
    let s = ludoEngine.createInitialState({
      matchId: 'l1',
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

    // Second 6 -> move token 0 to 6
    res = ludoEngine.applyAction(s, 's1', { type: 'ROLL_DICE', resolvedRoll: 6 }, 1300);
    if (!res.ok) return;
    s = res.state;
    res = ludoEngine.applyAction(s, 's1', { type: 'MOVE_TOKEN', tokenIndex: 0 }, 1400);
    if (!res.ok) return;
    s = res.state;
    expect(s.board[0]?.tokens[0]?.progress).toBe(6);

    // Third consecutive 6 -> cancelled, turn moves to s2, previous two moves preserved!
    res = ludoEngine.applyAction(s, 's1', { type: 'ROLL_DICE', resolvedRoll: 6 }, 1500);
    if (!res.ok) return;
    s = res.state;
    expect(s.lastMove?.cancelledThirdSix).toBe(true);
    expect(s.board[0]?.tokens[0]?.progress).toBe(6);
    expect(s.activeSeatId).toBe('s2');
  });

  it('captures exposed opposing token on non-safe outer square and grants bonus roll', () => {
    const base = ludoEngine.createInitialState({
      matchId: 'l2',
      players: PLAYERS,
      config: { preset: 'fast' },
      nowMs: 1000,
    });
    // s1 starts at 0, s2 starts at 13. Place s1 token 0 at progress 12 (outer 12), s2 token 0 at progress 0 (outer 13, SAFE) and token 1 at progress 1 (outer 14, UNSAFE)
    const staged = {
      ...base,
      board: [
        {
          ...base.board[0]!,
          tokens: [
            { tokenIndex: 0, progress: 12 },
            { tokenIndex: 1, progress: -1 },
            { tokenIndex: 2, progress: -1 },
            { tokenIndex: 3, progress: -1 },
          ],
        },
        {
          ...base.board[1]!,
          tokens: [
            { tokenIndex: 0, progress: 0 },
            { tokenIndex: 1, progress: 1 },
            { tokenIndex: 2, progress: -1 },
            { tokenIndex: 3, progress: -1 },
          ],
        },
      ],
    };

    const rolled = ludoEngine.applyAction(staged, 's1', { type: 'ROLL_DICE', resolvedRoll: 2 }, 1100);
    expect(rolled.ok).toBe(true);
    if (!rolled.ok) return;
    const moved = ludoEngine.applyAction(rolled.state, 's1', { type: 'MOVE_TOKEN', tokenIndex: 0 }, 1200);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;

    expect(moved.state.lastMove?.capturedCount).toBe(1);
    expect(moved.state.board[1]?.tokens[1]?.progress).toBe(-1);
    expect(moved.state.activeSeatId).toBe('s1');
  });
});
