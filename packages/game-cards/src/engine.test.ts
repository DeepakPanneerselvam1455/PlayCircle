import { describe, expect, it } from 'vitest';
import { createSeededRandomSource, type PlayerSeat } from '@playcircle/core';
import { PrismCardsEngine } from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Priya', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

function totalCards(state: ReturnType<PrismCardsEngine['createInitialState']>): number {
  const inHands = Object.values(state.hands).reduce((s, h) => s + h.length, 0);
  return state.drawPile.length + state.discardPile.length + inHands;
}

describe('@playcircle/game-cards', () => {
  it('strictly isolates hidden opponent hands and draw pile order in player views', () => {
    const engine = new PrismCardsEngine('classic', createSeededRandomSource(42));
    const state = engine.createInitialState({
      matchId: 'cc-1',
      players: PLAYERS,
      config: {},
      nowMs: 1000,
    });
    expect(totalCards(state)).toBe(108);

    const view1 = engine.getPlayerView(state, 's1');
    expect(view1.myHand).toHaveLength(7);
    expect(view1.opponentCounts.s2).toBe(7);
    expect('hands' in view1).toBe(false);
    expect('drawPile' in view1).toBe(false);
  });

  it('conserves all cards across draw and play actions in Classic', () => {
    const engine = new PrismCardsEngine('classic', createSeededRandomSource(99));
    let state = engine.createInitialState({
      matchId: 'cc-2',
      players: PLAYERS,
      config: {},
      nowMs: 1000,
    });
    const drawn = engine.applyAction(state, 's1', { type: 'DRAW_CARD' }, 1100);
    expect(drawn.ok).toBe(true);
    if (!drawn.ok) return;
    state = drawn.state;
    expect(totalCards(state)).toBe(108);
    expect(state.hands.s1).toHaveLength(8);
  });

  it('eliminates players reaching 25 cards in Extreme (Prism Surge) mode', () => {
    const engine = new PrismCardsEngine('extreme', createSeededRandomSource(7));
    const base = engine.createInitialState({
      matchId: 'ce-1',
      players: PLAYERS,
      config: { eliminationThreshold: 25 },
      nowMs: 1000,
    });
    const staged = {
      ...base,
      pendingDrawPenalty: 20,
    };
    const res = engine.applyAction(staged, 's1', { type: 'DRAW_CARD' }, 1200);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.eliminatedSeatIds).toContain('s1');
    expect(res.state.phase).toBe('finished');
    expect(res.state.result?.placements[0]?.seatId).toBe('s2');
  });
});
