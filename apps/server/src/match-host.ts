import {
  createSecureRandomSource,
  rollFairDie,
  type GameModeId,
  type PlayerSeat,
  type RandomSource,
} from '@playcircle/core';
import { PrismCardsEngine, type PrismAction, type PrismState } from '@playcircle/game-cards';
import { chessEngine, type ChessAction, type ChessState } from '@playcircle/game-chess';
import { ludoEngine, type LudoAction, type LudoState } from '@playcircle/game-ludo';
import {
  snakesAndLaddersEngine,
  type SnakesAction,
  type SnakesState,
} from '@playcircle/game-snakes-ladders';
import {
  getEligiblePrompts,
  truthOrDareEngine,
  type TodAction,
  type TodDifficulty,
  type TodGroup,
  type TodPrompt,
  type TodState,
} from '@playcircle/game-truth-or-dare';
import { resolveTodPromptForServer } from './tod-ai.js';

export type AnyMatchState = SnakesState | TodState | LudoState | PrismState | ChessState;

export class MatchHost {
  private readonly matches = new Map<string, AnyMatchState>();
  private readonly rng: RandomSource;
  private readonly classicEngine: PrismCardsEngine;
  private readonly extremeEngine: PrismCardsEngine;

  constructor(rng: RandomSource = createSecureRandomSource()) {
    this.rng = rng;
    this.classicEngine = new PrismCardsEngine('classic', rng);
    this.extremeEngine = new PrismCardsEngine('extreme', rng);
  }

  getMatch(matchId: string): AnyMatchState | undefined {
    return this.matches.get(matchId);
  }

  deleteMatch(matchId: string): void {
    this.matches.delete(matchId);
  }

  startMatch(params: {
    matchId: string;
    gameId: GameModeId;
    players: readonly PlayerSeat[];
    options?: Record<string, boolean | number | string>;
    nowMs: number;
  }): AnyMatchState {
    const { matchId, gameId, players, options = {}, nowMs } = params;
    let state: AnyMatchState;

    switch (gameId) {
      case 'snakes-and-ladders':
        state = snakesAndLaddersEngine.createInitialState({
          matchId,
          players,
          config: {
            extraTurnOnSix: typeof options.extraTurnOnSix === 'boolean' ? options.extraTurnOnSix : true,
            exactFinish: typeof options.exactFinish === 'boolean' ? options.exactFinish : true,
          },
          nowMs,
        });
        break;
      case 'truth-or-dare':
        state = truthOrDareEngine.createInitialState({
          matchId,
          players,
          config: {
            group: (options.group as TodGroup) ?? 'friends',
            requestedDifficulty: (options.difficulty as TodDifficulty) ?? 'normal',
            selectorMode: 'rotating',
            totalRounds: typeof options.totalRounds === 'number' ? options.totalRounds : 10,
            scoringEnabled: Boolean(options.scoringEnabled),
            minPlayerAge: typeof options.minPlayerAge === 'number' ? options.minPlayerAge : 18,
            adultOptIn: Boolean(options.adultOptIn),
            preferences: [],
          },
          nowMs,
        });
        break;
      case 'ludo':
        state = ludoEngine.createInitialState({
          matchId,
          players,
          config: {
            preset: (options.preset as 'standard' | 'quick' | 'fast') ?? 'standard',
            blockades: Boolean(options.blockades),
            captureRequired: Boolean(options.captureRequired),
          },
          nowMs,
        });
        break;
      case 'cards-classic':
        state = this.classicEngine.createInitialState({
          matchId,
          players,
          config: {
            challengePolicy: (options.challengePolicy as 'casual' | 'strict') ?? 'casual',
          },
          nowMs,
        });
        break;
      case 'cards-extreme':
        state = this.extremeEngine.createInitialState({
          matchId,
          players,
          config: {
            eliminationThreshold: 25,
            handSwapEnabled: true,
          },
          nowMs,
        });
        break;
      case 'chess':
        state = chessEngine.createInitialState({
          matchId,
          players,
          config: {
            clockPreset:
              (options.clockPreset as 'untimed' | '1+0' | '3+2' | '5+0' | '10+5' | '15+10') ?? '5+0',
          },
          nowMs,
        });
        break;
    }

    this.matches.set(matchId, state);
    return state;
  }

  /** Resolves an AI-generated Truth or Dare prompt on the server (never trusts client prompts). */
  async resolveTodPrompt(
    matchId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<TodPrompt | null> {
    const current = this.matches.get(matchId);
    if (!current || current.gameId !== 'truth-or-dare') return null;
    if (type !== 'CHOOSE_TYPE' && type !== 'REPLACE_PROMPT') return null;
    const promptType =
      type === 'CHOOSE_TYPE'
        ? payload.promptType === 'dare'
          ? 'dare'
          : 'truth'
        : current.currentPrompt?.type;
    if (!promptType) return null;
    return resolveTodPromptForServer(current, promptType, this.rng);
  }

  /** Applies an action with server-injected randomness (never trusts client rolls). */
  applyAction(
    matchId: string,
    seatId: string,
    type: string,
    payload: Record<string, unknown>,
    nowMs: number,
    serverResolvedPrompt?: TodPrompt | null,
  ):
    | { ok: true; state: AnyMatchState }
    | { ok: false; code: string; message: string } {
    const current = this.matches.get(matchId);
    if (!current) {
      return { ok: false, code: 'ROOM_GONE', message: 'Match not found.' };
    }

    let outcome:
      | { ok: true; state: AnyMatchState }
      | { ok: false; code: string; message: string };

    if (current.gameId === 'snakes-and-ladders') {
      const action: SnakesAction = {
        type: 'ROLL_DICE',
        resolvedRoll: rollFairDie(),
      };
      outcome = snakesAndLaddersEngine.applyAction(current, seatId, action, nowMs);
    } else if (current.gameId === 'ludo') {
      const action: LudoAction =
        type === 'ROLL_DICE'
          ? { type: 'ROLL_DICE', resolvedRoll: rollFairDie() }
          : { type: 'MOVE_TOKEN', tokenIndex: Number(payload.tokenIndex ?? 0) };
      outcome = ludoEngine.applyAction(current, seatId, action, nowMs);
    } else if (current.gameId === 'truth-or-dare') {
      let action: TodAction;
      if (type === 'CHOOSE_TYPE') {
        const promptType = payload.promptType === 'dare' ? 'dare' : 'truth';
        if (serverResolvedPrompt) {
          action = {
            type: 'CHOOSE_TYPE',
            promptType,
            resolvedPromptId: serverResolvedPrompt.id,
            resolvedPrompt: serverResolvedPrompt,
          };
        } else {
          const eligible = getEligiblePrompts(current, promptType);
          const picked =
            eligible.length > 0 ? eligible[this.rng.nextInt(0, eligible.length - 1)]?.id ?? '' : '';
          action = { type: 'CHOOSE_TYPE', promptType, resolvedPromptId: picked };
        }
      } else if (type === 'REPLACE_PROMPT') {
        if (serverResolvedPrompt) {
          action = {
            type: 'REPLACE_PROMPT',
            resolvedPromptId: serverResolvedPrompt.id,
            resolvedPrompt: serverResolvedPrompt,
          };
        } else {
          const eligible = getEligiblePrompts(current, current.currentPrompt?.type);
          const picked =
            eligible.length > 0 ? eligible[this.rng.nextInt(0, eligible.length - 1)]?.id ?? '' : '';
          action = { type: 'REPLACE_PROMPT', resolvedPromptId: picked };
        }
      } else if (type === 'SKIP_PROMPT') {
        action = { type: 'SKIP_PROMPT' };
      } else if (type === 'COMPLETE_PROMPT') {
        action = { type: 'COMPLETE_PROMPT' };
      } else if (type === 'RESTART_POOL') {
        action = { type: 'RESTART_POOL' };
      } else if (type === 'REPORT_PROMPT') {
        action = { type: 'REPORT_PROMPT', promptId: String(payload.promptId ?? '') };
      } else {
        action = { type: 'END_GAME' };
      }
      outcome = truthOrDareEngine.applyAction(current, seatId, action, nowMs);
    } else if (current.gameId === 'cards-classic' || current.gameId === 'cards-extreme') {
      const eng = current.gameId === 'cards-classic' ? this.classicEngine : this.extremeEngine;
      const action = { ...payload, type } as PrismAction;
      outcome = eng.applyAction(current, seatId, action, nowMs);
    } else if (current.gameId === 'chess') {
      const action = { ...payload, type } as ChessAction;
      outcome = chessEngine.applyAction(current, seatId, action, nowMs);
    } else {
      return { ok: false, code: 'INVALID_ACTION', message: 'Unsupported game mode.' };
    }

    if (outcome.ok) {
      this.matches.set(matchId, outcome.state);
    }
    return outcome;
  }

  getPlayerView(state: AnyMatchState, seatId: string | null): unknown {
    switch (state.gameId) {
      case 'snakes-and-ladders':
        return snakesAndLaddersEngine.getPlayerView(state, seatId);
      case 'truth-or-dare':
        return truthOrDareEngine.getPlayerView(state, seatId);
      case 'ludo':
        return ludoEngine.getPlayerView(state, seatId);
      case 'cards-classic':
        return this.classicEngine.getPlayerView(state, seatId);
      case 'cards-extreme':
        return this.extremeEngine.getPlayerView(state, seatId);
      case 'chess':
        return chessEngine.getPlayerView(state, seatId);
    }
  }
}
