import { describe, expect, it } from 'vitest';
import { GAME_MODES, type PlayerSeat } from '../../packages/core/src/index.js';
import { PrismCardsEngine } from '../../packages/game-cards/src/index.js';
import { chessEngine } from '../../packages/game-chess/src/index.js';
import { ludoEngine } from '../../packages/game-ludo/src/index.js';
import { snakesAndLaddersEngine } from '../../packages/game-snakes-ladders/src/index.js';
import { truthOrDareEngine } from '../../packages/game-truth-or-dare/src/index.js';

function makeSeats(count: number): PlayerSeat[] {
  const avatars = ['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star'] as const;
  return Array.from({ length: count }, (_, idx) => ({
    seatId: `s-${idx + 1}`,
    guestId: `g-${idx + 1}`,
    nickname: `Player ${idx + 1}`,
    avatar: avatars[idx % avatars.length] ?? 'circle',
    isBot: false,
    connected: true,
    ready: true,
    isHost: idx === 0,
  }));
}

function tryCreate(modeId: string, count: number): void {
  const players = makeSeats(count);
  const nowMs = 1000;
  switch (modeId) {
    case 'snakes-and-ladders':
      snakesAndLaddersEngine.createInitialState({ matchId: 't', players, config: {}, nowMs });
      break;
    case 'ludo':
      ludoEngine.createInitialState({ matchId: 't', players, config: {}, nowMs });
      break;
    case 'cards-classic':
      new PrismCardsEngine('classic').createInitialState({ matchId: 't', players, config: {}, nowMs });
      break;
    case 'cards-extreme':
      new PrismCardsEngine('extreme').createInitialState({ matchId: 't', players, config: {}, nowMs });
      break;
    case 'truth-or-dare':
      truthOrDareEngine.createInitialState({
        matchId: 't',
        players,
        config: {
          group: 'friends',
          requestedDifficulty: 'normal',
          selectorMode: 'rotating',
          totalRounds: 4,
          scoringEnabled: false,
          minPlayerAge: 18,
          preferences: [],
        },
        nowMs,
      });
      break;
    case 'chess':
      chessEngine.createInitialState({ matchId: 't', players, config: {}, nowMs });
      break;
    default:
      throw new Error(`Unknown mode ${modeId}`);
  }
}

describe('GAME_MODES catalogue vs engine seat boundaries', () => {
  for (const mode of GAME_MODES) {
    it(`${mode.id} accepts [${mode.minPlayers}..${mode.maxPlayers}] and rejects min-1`, () => {
      for (let count = mode.minPlayers; count <= mode.maxPlayers; count += 1) {
        expect(() => tryCreate(mode.id, count)).not.toThrow();
      }
      expect(() => tryCreate(mode.id, mode.minPlayers - 1)).toThrow();
      if (mode.id !== 'truth-or-dare') {
        expect(() => tryCreate(mode.id, mode.maxPlayers + 1)).toThrow();
      }
    });
  }
});
