import type {
  EngineOutcome,
  EngineValidationResult,
  GameEngine,
  GameResult,
  PlayerSeat,
} from '@playcircle/core';
import {
  COLOR_ORDER,
  FINISHED_PROGRESS,
  SAFE_OUTER_SQUARES,
  START_INDICES,
  getLegalTokenIndicesForRoll,
  toOuterSquare,
} from './rules.js';
import {
  DEFAULT_LUDO_CONFIG,
  type LudoAction,
  type LudoConfig,
  type LudoPlayerState,
  type LudoPlayerView,
  type LudoState,
} from './types.js';

function nextSeat(state: LudoState, currentSeatId: string): string | null {
  const idx = state.players.findIndex((p) => p.seatId === currentSeatId);
  if (idx === -1) return state.players[0]?.seatId ?? null;
  for (let offset = 1; offset <= state.players.length; offset += 1) {
    const candidate = state.players[(idx + offset) % state.players.length];
    if (candidate && !state.finishOrder.includes(candidate.seatId)) {
      return candidate.seatId;
    }
  }
  return null;
}

function buildResult(state: LudoState, finishedAt: number): GameResult {
  const finishedSet = new Set(state.finishOrder);
  const remaining = state.board
    .filter((p) => !finishedSet.has(p.seatId))
    .sort((a, b) => {
      const scoreA = a.tokens.reduce((sum, t) => sum + Math.max(0, t.progress + 1), 0);
      const scoreB = b.tokens.reduce((sum, t) => sum + Math.max(0, t.progress + 1), 0);
      return scoreB - scoreA;
    });

  const ordered = [...state.finishOrder, ...remaining.map((r) => r.seatId)];
  return {
    matchId: state.matchId,
    gameId: 'ludo',
    reason: 'WIN',
    finishedAt,
    durationMs: Math.max(0, finishedAt - state.startedAt),
    placements: ordered.map((seatId, i) => {
      const seat = state.players.find((p) => p.seatId === seatId);
      const ps = state.board.find((b) => b.seatId === seatId);
      const finishedCount = ps ? ps.tokens.filter((t) => t.progress === FINISHED_PROGRESS).length : 0;
      return {
        seatId,
        guestId: seat?.guestId ?? seatId,
        nickname: seat?.nickname ?? seatId,
        place: i + 1,
        score: finishedCount,
      };
    }),
  };
}

export class LudoEngine
  implements GameEngine<LudoState, LudoAction, Partial<LudoConfig>, LudoPlayerView>
{
  readonly gameId = 'ludo' as const;
  readonly rulesVersion = 1;

  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: Partial<LudoConfig>;
    nowMs: number;
  }): LudoState {
    if (params.players.length < 2 || params.players.length > 4) {
      throw new Error('Ludo requires 2 to 4 players.');
    }

    const config: LudoConfig = {
      ...DEFAULT_LUDO_CONFIG,
      ...params.config,
      tokensToWin: params.config.preset === 'quick' ? 1 : (params.config.tokensToWin ?? 4),
    };

    const board: LudoPlayerState[] = params.players.map((p, idx) => ({
      seatId: p.seatId,
      color: COLOR_ORDER[idx] ?? 'violet',
      startIndex: START_INDICES[idx] ?? 0,
      hasCaptured: false,
      tokens: [0, 1, 2, 3].map((tokenIndex) => ({
        tokenIndex,
        progress: config.preset === 'fast' && tokenIndex === 0 ? 0 : -1,
      })),
    }));

    return {
      matchId: params.matchId,
      gameId: 'ludo',
      rulesVersion: this.rulesVersion,
      version: 0,
      phase: 'playing',
      players: params.players,
      activeSeatId: params.players[0]?.seatId ?? null,
      startedAt: params.nowMs,
      updatedAt: params.nowMs,
      result: null,
      config,
      board,
      pendingRoll: null,
      consecutiveSixes: 0,
      lastMove: null,
      finishOrder: [],
    };
  }

  validateAction(state: LudoState, seatId: string, action: LudoAction): EngineValidationResult {
    if (state.phase !== 'playing') {
      return { ok: false, code: 'MATCH_FINISHED', message: 'Match has ended.' };
    }
    if (state.activeSeatId !== seatId) {
      return { ok: false, code: 'WRONG_TURN', message: 'It is not your turn.' };
    }

    const player = state.board.find((b) => b.seatId === seatId);
    if (!player) return { ok: false, code: 'ACCESS_DENIED', message: 'Seat not found.' };

    if (action.type === 'ROLL_DICE') {
      if (state.pendingRoll !== null) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Move a token before rolling again.' };
      }
      if (!Number.isInteger(action.resolvedRoll) || action.resolvedRoll < 1 || action.resolvedRoll > 6) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Die roll must be 1 to 6.' };
      }
      return { ok: true };
    }

    if (state.pendingRoll === null) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Roll the die first.' };
    }
    const legal = getLegalTokenIndicesForRoll(state, player, state.pendingRoll);
    if (!legal.includes(action.tokenIndex)) {
      return { ok: false, code: 'ILLEGAL_ACTION', message: 'That token cannot legally move.' };
    }
    return { ok: true };
  }

  getLegalActions(state: LudoState, seatId: string): readonly LudoAction[] {
    if (state.phase !== 'playing' || state.activeSeatId !== seatId) return [];
    if (state.pendingRoll === null) {
      return [{ type: 'ROLL_DICE', resolvedRoll: 1 }];
    }
    const player = state.board.find((b) => b.seatId === seatId);
    if (!player) return [];
    return getLegalTokenIndicesForRoll(state, player, state.pendingRoll).map((tokenIndex) => ({
      type: 'MOVE_TOKEN' as const,
      tokenIndex,
    }));
  }

  applyAction(
    state: LudoState,
    seatId: string,
    action: LudoAction,
    nowMs: number,
  ): EngineOutcome<LudoState> {
    const check = this.validateAction(state, seatId, action);
    if (!check.ok) {
      return { ok: false, code: check.code ?? 'INVALID_ACTION', message: check.message ?? 'Illegal move.' };
    }

    const player = state.board.find((b) => b.seatId === seatId);
    if (!player) return { ok: false, code: 'ACCESS_DENIED', message: 'Seat not found.' };

    if (action.type === 'ROLL_DICE') {
      const roll = action.resolvedRoll;
      const nextSixes = roll === 6 ? state.consecutiveSixes + 1 : 0;

      // Cancel ONLY the third consecutive six; preserve previous two moves
      if (nextSixes >= 3) {
        return {
          ok: true,
          state: {
            ...state,
            version: state.version + 1,
            updatedAt: nowMs,
            activeSeatId: nextSeat(state, seatId),
            pendingRoll: null,
            consecutiveSixes: 0,
            lastMove: {
              seatId,
              roll,
              tokenIndex: null,
              fromProgress: null,
              toProgress: null,
              capturedCount: 0,
              cancelledThirdSix: true,
              bonusRoll: false,
            },
          },
          events: [],
        };
      }

      const legal = getLegalTokenIndicesForRoll(state, player, roll);
      if (legal.length === 0) {
        // No legal moves: turn advances cleanly
        return {
          ok: true,
          state: {
            ...state,
            version: state.version + 1,
            updatedAt: nowMs,
            activeSeatId: nextSeat(state, seatId),
            pendingRoll: null,
            consecutiveSixes: 0,
            lastMove: {
              seatId,
              roll,
              tokenIndex: null,
              fromProgress: null,
              toProgress: null,
              capturedCount: 0,
              cancelledThirdSix: false,
              bonusRoll: false,
            },
          },
          events: [],
        };
      }

      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          pendingRoll: roll,
          consecutiveSixes: nextSixes,
        },
        events: [],
      };
    }

    // MOVE_TOKEN
    const roll = state.pendingRoll ?? 1;
    const token = player.tokens.find((t) => t.tokenIndex === action.tokenIndex);
    if (!token) return { ok: false, code: 'ILLEGAL_ACTION', message: 'Invalid token.' };

    const fromProgress = token.progress;
    const toProgress = fromProgress === -1 ? 0 : fromProgress + roll;
    const targetOuter = toOuterSquare(player.startIndex, toProgress);

    let capturedCount = 0;
    const nextBoard = state.board.map((p) => {
      if (p.seatId === seatId) {
        return {
          ...p,
          tokens: p.tokens.map((t) =>
            t.tokenIndex === action.tokenIndex ? { ...t, progress: toProgress } : t,
          ),
        };
      }
      if (targetOuter !== null && !SAFE_OUTER_SQUARES.has(targetOuter)) {
        let localCaptures = 0;
        const updatedTokens = p.tokens.map((t) => {
          if (toOuterSquare(p.startIndex, t.progress) === targetOuter) {
            localCaptures += 1;
            return { ...t, progress: -1 };
          }
          return t;
        });
        capturedCount += localCaptures;
        return localCaptures > 0 ? { ...p, tokens: updatedTokens } : p;
      }
      return p;
    });

    const finalBoard =
      capturedCount > 0
        ? nextBoard.map((p) => (p.seatId === seatId ? { ...p, hasCaptured: true } : p))
        : nextBoard;

    const updatedSelf = finalBoard.find((p) => p.seatId === seatId);
    const finishedCount = updatedSelf
      ? updatedSelf.tokens.filter((t) => t.progress === FINISHED_PROGRESS).length
      : 0;

    const playerWon = finishedCount >= state.config.tokensToWin;
    const nextFinishOrder =
      playerWon && !state.finishOrder.includes(seatId)
        ? [...state.finishOrder, seatId]
        : state.finishOrder;

    const gameOver = nextFinishOrder.length >= 1;
    // Check victory BEFORE granting extra roll; max 1 bonus roll per accepted move
    const bonusRoll =
      !gameOver && (roll === 6 || capturedCount > 0 || toProgress === FINISHED_PROGRESS);

    const draft: LudoState = {
      ...state,
      version: state.version + 1,
      updatedAt: nowMs,
      phase: gameOver ? 'finished' : 'playing',
      activeSeatId: gameOver ? null : bonusRoll ? seatId : nextSeat(state, seatId),
      board: finalBoard,
      pendingRoll: null,
      consecutiveSixes: bonusRoll && roll === 6 ? state.consecutiveSixes : 0,
      finishOrder: nextFinishOrder,
      lastMove: {
        seatId,
        roll,
        tokenIndex: action.tokenIndex,
        fromProgress,
        toProgress,
        capturedCount,
        cancelledThirdSix: false,
        bonusRoll,
      },
      result: null,
    };

    return {
      ok: true,
      state: gameOver ? { ...draft, result: buildResult(draft, nowMs) } : draft,
      events: [],
    };
  }

  getPlayerView(state: LudoState, seatId: string | null): LudoPlayerView {
    const isMyTurn = state.phase === 'playing' && seatId !== null && state.activeSeatId === seatId;
    const player = seatId ? state.board.find((b) => b.seatId === seatId) : undefined;
    const legalTokenIndices =
      isMyTurn && player && state.pendingRoll !== null
        ? getLegalTokenIndicesForRoll(state, player, state.pendingRoll)
        : [];

    return {
      matchId: state.matchId,
      gameId: state.gameId,
      version: state.version,
      phase: state.phase,
      players: state.players,
      activeSeatId: state.activeSeatId,
      config: state.config,
      board: state.board,
      pendingRoll: state.pendingRoll,
      consecutiveSixes: state.consecutiveSixes,
      legalTokenIndices,
      canRoll: isMyTurn && state.pendingRoll === null,
      lastMove: state.lastMove,
      finishOrder: state.finishOrder,
      result: state.result,
    };
  }

  isGameOver(state: LudoState): boolean {
    return state.phase === 'finished';
  }

  calculateResult(state: LudoState): GameResult | null {
    return state.result;
  }

  serializeState(state: LudoState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): LudoState {
    return JSON.parse(serialized) as LudoState;
  }
}

export const ludoEngine = new LudoEngine();
