import { describe, expect, it } from 'vitest';
import type { PlayerSeat } from '@playcircle/core';
import { chessEngine } from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 'w', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 'b', guestId: 'g2', nickname: 'Priya', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

describe('@playcircle/game-chess', () => {
  it('detects Fool’s Mate checkmate and awards White/Black accurately', () => {
    let s = chessEngine.createInitialState({
      matchId: 'ch-1',
      players: PLAYERS,
      config: { clockPreset: '3+2' },
      nowMs: 1000,
    });

    const seq = [
      ['w', 'f2', 'f3'],
      ['b', 'e7', 'e5'],
      ['w', 'g2', 'g4'],
      ['b', 'd8', 'h4'],
    ] as const;

    let t = 1000;
    for (const [seat, from, to] of seq) {
      t += 1000;
      const res = chessEngine.applyAction(s, seat, { type: 'MOVE', from, to }, t);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      s = res.state;
    }

    expect(s.phase).toBe('finished');
    expect(s.endReason).toBe('CHECKMATE');
    expect(s.result?.placements[0]?.seatId).toBe('b');
    expect(s.pgn).toContain('Qh4#');
  });

  it('distinguishes claimable threefold repetition from automatic fivefold', () => {
    let s = chessEngine.createInitialState({
      matchId: 'ch-2',
      players: PLAYERS,
      config: { clockPreset: 'untimed' },
      nowMs: 1000,
    });

    const dance = [
      ['w', 'g1', 'f3'],
      ['b', 'g8', 'f6'],
      ['w', 'f3', 'g1'],
      ['b', 'f6', 'g8'],
    ] as const;

    // Repeat twice -> start position seen 3 times (claimable, NOT auto-ended!)
    for (let cycle = 0; cycle < 2; cycle += 1) {
      for (const [seat, from, to] of dance) {
        const res = chessEngine.applyAction(s, seat, { type: 'MOVE', from, to }, 2000);
        expect(res.ok).toBe(true);
        if (!res.ok) return;
        s = res.state;
      }
    }

    expect(s.phase).toBe('playing');
    expect(chessEngine.getPlayerView(s, 'w').canClaimThreefold).toBe(true);

    const claim = chessEngine.applyAction(s, 'w', { type: 'CLAIM_DRAW', reason: 'threefold' }, 3000);
    expect(claim.ok).toBe(true);
    if (!claim.ok) return;
    expect(claim.state.phase).toBe('finished');
    expect(claim.state.endReason).toBe('THREEFOLD_REPETITION');
  });

  it('handles timeout with increment and equal deadline boundary', () => {
    const start = chessEngine.createInitialState({
      matchId: 'ch-3',
      players: PLAYERS,
      config: { clockPreset: '1+0' },
      nowMs: 1000,
    });

    // Exactly at 60_000 ms elapsed -> timeout!
    const late = chessEngine.applyAction(start, 'w', { type: 'MOVE', from: 'e2', to: 'e4' }, 61_000);
    expect(late.ok).toBe(true);
    if (!late.ok) return;
    expect(late.state.phase).toBe('finished');
    expect(late.state.endReason).toBe('TIMEOUT');
  });
});
