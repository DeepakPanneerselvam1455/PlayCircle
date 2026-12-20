import { describe, expect, it } from 'vitest';
import type { PlayerSeat } from '@playcircle/core';
import {
  LADDERS,
  SNAKES,
  snakesAndLaddersEngine,
  squareToBoardCoords,
} from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Rahul', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

describe('@playcircle/game-snakes-ladders', () => {
  it('implements approved Master V3.0 ladder and snake routes', () => {
    expect(LADDERS[3]).toBe(22);
    expect(LADDERS[82]).toBe(97);
    expect(SNAKES[99]).toBe(11);
    expect(SNAKES[17]).toBe(6);
  });

  it('handles 97+2 -> 99 -> 11, 97+3 -> win, and 97+4 -> overshoot stay', () => {
    const base = snakesAndLaddersEngine.createInitialState({
      matchId: 'm1',
      players: PLAYERS,
      config: { exactFinish: true, extraTurnOnSix: true },
      nowMs: 1000,
    });
    const at97 = { ...base, positions: { s1: 97, s2: 40 } };

    // 97 + 2 -> 99 -> snake to 11
    const slide = snakesAndLaddersEngine.applyAction(at97, 's1', { type: 'ROLL_DICE', resolvedRoll: 2 }, 2000);
    expect(slide.ok).toBe(true);
    if (!slide.ok) return;
    expect(slide.state.lastMove?.landingSquare).toBe(99);
    expect(slide.state.lastMove?.finalSquare).toBe(11);
    expect(slide.state.positions.s1).toBe(11);
    expect(slide.state.lastMove?.trigger).toBe('snake');

    // 97 + 3 -> 100 win
    const win = snakesAndLaddersEngine.applyAction(at97, 's1', { type: 'ROLL_DICE', resolvedRoll: 3 }, 2000);
    expect(win.ok).toBe(true);
    if (!win.ok) return;
    expect(win.state.phase).toBe('finished');
    expect(win.state.positions.s1).toBe(100);
    expect(win.state.result?.placements[0]?.seatId).toBe('s1');

    // 97 + 4 -> stays at 97
    const overshoot = snakesAndLaddersEngine.applyAction(at97, 's1', { type: 'ROLL_DICE', resolvedRoll: 4 }, 2000);
    expect(overshoot.ok).toBe(true);
    if (!overshoot.ok) return;
    expect(overshoot.state.positions.s1).toBe(97);
    expect(overshoot.state.lastMove?.trigger).toBe('overshoot');
    expect(overshoot.state.activeSeatId).toBe('s2');
  });

  it('rejects out-of-turn rolls and grants extra turn on 6', () => {
    const start = snakesAndLaddersEngine.createInitialState({
      matchId: 'm2',
      players: PLAYERS,
      config: {},
      nowMs: 1000,
    });
    const wrongTurn = snakesAndLaddersEngine.applyAction(start, 's2', { type: 'ROLL_DICE', resolvedRoll: 4 }, 1100);
    expect(wrongTurn.ok).toBe(false);
    if (!wrongTurn.ok) expect(wrongTurn.code).toBe('WRONG_TURN');

    const rolledSix = snakesAndLaddersEngine.applyAction(start, 's1', { type: 'ROLL_DICE', resolvedRoll: 6 }, 1200);
    expect(rolledSix.ok).toBe(true);
    if (!rolledSix.ok) return;
    expect(rolledSix.state.activeSeatId).toBe('s1');
    expect(rolledSix.state.lastMove?.extraTurn).toBe(true);
  });

  it('computes alternating row coordinates accurately', () => {
    expect(squareToBoardCoords(1)).toEqual({ row: 9, col: 0 });
    expect(squareToBoardCoords(10)).toEqual({ row: 9, col: 9 });
    expect(squareToBoardCoords(11)).toEqual({ row: 8, col: 9 });
    expect(squareToBoardCoords(100)).toEqual({ row: 0, col: 0 });
  });
});
