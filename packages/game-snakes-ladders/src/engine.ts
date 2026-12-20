import type {
  EngineOutcome,
  EngineValidationResult,
  GameEngine,
  GameResult,
  PlacementEntry,
  PlayerSeat,
} from '@playcircle/core';
import { buildSnakesPlayerView } from './player-view.js';
import { BOARD_SIZE, resolveSquareJump } from './rules.js';
import {
  DEFAULT_SNAKES_CONFIG,
  type SnakesAction,
  type SnakesConfig,
  type SnakesEvent,
  type SnakesMoveRecord,
  type SnakesPlayerView,
  type SnakesState,
} from './types.js';

function getNextSeatId(state: SnakesState, currentSeatId: string): string | null {
  const count = state.players.length;
  if (count === 0) return null;
  const idx = state.players.findIndex((p) => p.seatId === currentSeatId);
  if (idx === -1) return state.players[0]?.seatId ?? null;
  for (let offset = 1; offset <= count; offset += 1) {
    const candidate = state.players[(idx + offset) % count];
    if (candidate && !state.finishOrder.includes(candidate.seatId)) {
      return candidate.seatId;
    }
  }
  return null;
}

function buildResult(state: SnakesState, finishedAt: number): GameResult {
  const orderedIds = [...state.finishOrder];
  const remaining = state.players
    .filter((p) => !orderedIds.includes(p.seatId))
    .sort((a, b) => (state.positions[b.seatId] ?? 0) - (state.positions[a.seatId] ?? 0));

  const placements: PlacementEntry[] = [];
  let place = 1;
  for (const seatId of [...orderedIds, ...remaining.map((r) => r.seatId)]) {
    const player = state.players.find((p) => p.seatId === seatId);
    if (!player) continue;
    placements.push({
      seatId: player.seatId,
      guestId: player.guestId,
      nickname: player.nickname,
      place,
      score: state.positions[player.seatId] ?? 0,
    });
    place += 1;
  }

  return {
    matchId: state.matchId,
    gameId: 'snakes-and-ladders',
    reason: 'WIN',
    finishedAt,
    durationMs: Math.max(0, finishedAt - state.startedAt),
    placements,
  };
}

export class SnakesAndLaddersEngine
  implements GameEngine<SnakesState, SnakesAction, Partial<SnakesConfig>, SnakesPlayerView, SnakesEvent>
{
  readonly gameId = 'snakes-and-ladders' as const;
  readonly rulesVersion = 1;

  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: Partial<SnakesConfig>;
    nowMs: number;
  }): SnakesState {
    if (params.players.length < 2 || params.players.length > 4) {
      throw new Error('Snakes and Ladders requires 2 to 4 players.');
    }

    const positions: Record<string, number> = {};
    for (const player of params.players) {
      positions[player.seatId] = 0;
    }

    return {
      matchId: params.matchId,
      gameId: 'snakes-and-ladders',
      rulesVersion: this.rulesVersion,
      version: 0,
      phase: 'playing',
      players: params.players,
      activeSeatId: params.players[0]?.seatId ?? null,
      startedAt: params.nowMs,
      updatedAt: params.nowMs,
      result: null,
      config: { ...DEFAULT_SNAKES_CONFIG, ...params.config },
      positions,
      turnNumber: 1,
      lastMove: null,
      finishOrder: [],
      consecutiveSixes: 0,
    };
  }

  validateAction(state: SnakesState, seatId: string, action: SnakesAction): EngineValidationResult {
    if (state.phase !== 'playing') {
      return { ok: false, code: 'MATCH_FINISHED', message: 'Match is not active.' };
    }
    if (state.activeSeatId !== seatId) {
      return { ok: false, code: 'WRONG_TURN', message: 'It is not your turn to roll.' };
    }
    if (!Number.isInteger(action.resolvedRoll) || action.resolvedRoll < 1 || action.resolvedRoll > 6) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Die roll must be an integer 1 to 6.' };
    }
    return { ok: true };
  }

  getLegalActions(state: SnakesState, seatId: string): readonly SnakesAction[] {
    if (state.phase !== 'playing' || state.activeSeatId !== seatId) {
      return [];
    }
    return [{ type: 'ROLL_DICE', resolvedRoll: 1 }];
  }

  applyAction(
    state: SnakesState,
    seatId: string,
    action: SnakesAction,
    nowMs: number,
  ): EngineOutcome<SnakesState, SnakesEvent> {
    const check = this.validateAction(state, seatId, action);
    if (!check.ok) {
      return {
        ok: false,
        code: check.code ?? 'INVALID_ACTION',
        message: check.message ?? 'Illegal move.',
      };
    }

    const fromSquare = state.positions[seatId] ?? 0;
    const roll = action.resolvedRoll;
    const rawTarget = fromSquare + roll;

    let landingSquare = rawTarget;
    let finalSquare = rawTarget;
    let trigger: SnakesMoveRecord['trigger'] = 'none';

    if (rawTarget > BOARD_SIZE) {
      if (state.config.exactFinish) {
        landingSquare = fromSquare;
        finalSquare = fromSquare;
        trigger = 'overshoot';
      } else {
        landingSquare = BOARD_SIZE;
        finalSquare = BOARD_SIZE;
        trigger = 'win';
      }
    } else if (rawTarget === BOARD_SIZE) {
      landingSquare = BOARD_SIZE;
      finalSquare = BOARD_SIZE;
      trigger = 'win';
    } else {
      const jump = resolveSquareJump(rawTarget);
      finalSquare = jump.finalSquare;
      trigger = jump.trigger;
      if (finalSquare === BOARD_SIZE) {
        trigger = 'win';
      }
    }

    const nextPositions = { ...state.positions, [seatId]: finalSquare };
    const nextFinishOrder =
      trigger === 'win' && !state.finishOrder.includes(seatId)
        ? [...state.finishOrder, seatId]
        : state.finishOrder;

    const finished = trigger === 'win' && nextFinishOrder.length >= 1;
    const extraTurn = !finished && state.config.extraTurnOnSix && roll === 6;

    const move: SnakesMoveRecord = {
      turnNumber: state.turnNumber,
      seatId,
      roll,
      fromSquare,
      landingSquare,
      finalSquare,
      trigger,
      extraTurn,
    };

    const nextActiveSeatId = finished
      ? null
      : extraTurn
        ? seatId
        : getNextSeatId(state, seatId);

    const draftState: SnakesState = {
      ...state,
      version: state.version + 1,
      phase: finished ? 'finished' : 'playing',
      activeSeatId: nextActiveSeatId,
      updatedAt: nowMs,
      positions: nextPositions,
      turnNumber: state.turnNumber + 1,
      lastMove: move,
      finishOrder: nextFinishOrder,
      consecutiveSixes: extraTurn ? state.consecutiveSixes + 1 : 0,
      result: null,
    };

    const finalState: SnakesState = finished
      ? { ...draftState, result: buildResult(draftState, nowMs) }
      : draftState;

    const events: SnakesEvent[] = [{ type: 'DICE_ROLLED', move }];
    if (finished) {
      events.push({ type: 'GAME_FINISHED', winnerSeatId: seatId });
    }

    return { ok: true, state: finalState, events };
  }

  getPlayerView(state: SnakesState, seatId: string | null): SnakesPlayerView {
    return buildSnakesPlayerView(state, seatId);
  }

  isGameOver(state: SnakesState): boolean {
    return state.phase === 'finished';
  }

  calculateResult(state: SnakesState): GameResult | null {
    return state.result;
  }

  serializeState(state: SnakesState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): SnakesState {
    return JSON.parse(serialized) as SnakesState;
  }
}

export const snakesAndLaddersEngine = new SnakesAndLaddersEngine();
