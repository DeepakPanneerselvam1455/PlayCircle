import { describe, expect, it } from 'vitest';
import { createSeededRandomSource, type PlayerSeat } from '@playcircle/core';
import { PrismCardsEngine } from '@playcircle/game-cards';
import { chessEngine } from '@playcircle/game-chess';
import { ludoEngine } from '@playcircle/game-ludo';
import { snakesAndLaddersEngine } from '@playcircle/game-snakes-ladders';
import {
  chooseCardsBotAction,
  chooseChessBotAction,
  chooseLudoBotAction,
  chooseSnakesBotAction,
} from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Bot', avatar: 'diamond', isBot: true, botDifficulty: 'hard', connected: true, ready: true, isHost: false },
];

describe('@playcircle/bots fairness and legality', () => {
  it('chooses valid Snakes, Ludo, and Chess bot actions from permitted views only', () => {
    const rng = createSeededRandomSource(42);

    const snakes = snakesAndLaddersEngine.createInitialState({ matchId: 'b1', players: PLAYERS, config: {}, nowMs: 1 });
    expect(chooseSnakesBotAction(snakesAndLaddersEngine.getPlayerView(snakes, 's1'), 4)?.resolvedRoll).toBe(4);

    const ludo = ludoEngine.createInitialState({ matchId: 'b2', players: PLAYERS, config: { preset: 'fast' }, nowMs: 1 });
    const ludoAction = chooseLudoBotAction(ludoEngine.getPlayerView(ludo, 's1'), 's1', 'hard', rng, 3);
    expect(ludoAction?.type).toBe('ROLL_DICE');

    const chess = chessEngine.createInitialState({ matchId: 'b3', players: PLAYERS, config: { clockPreset: 'untimed' }, nowMs: 1 });
    const chessAction = chooseChessBotAction(chessEngine.getPlayerView(chess, 's1'), 'hard', rng);
    expect(chessAction?.type).toBe('MOVE');
  });

  it('produces identical card bot decisions when hidden opponent hands differ', () => {
    const engine = new PrismCardsEngine('classic', createSeededRandomSource(123));
    const sA = engine.createInitialState({ matchId: 'c1', players: PLAYERS, config: {}, nowMs: 1 });
    // Swap hidden opponent hand order/contents while keeping own hand & public count identical
    const sB = {
      ...sA,
      hands: {
        ...sA.hands,
        s2: [...(sA.hands.s2 ?? [])].reverse(),
      },
    };

    const actionA = chooseCardsBotAction(engine.getPlayerView(sA, 's1'), 'hard', createSeededRandomSource(7));
    const actionB = chooseCardsBotAction(engine.getPlayerView(sB, 's1'), 'hard', createSeededRandomSource(7));
    expect(actionA).toEqual(actionB);
  });
});
