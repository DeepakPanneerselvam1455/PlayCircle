import { Chess } from 'chess.js';
import type {
  EngineOutcome,
  EngineValidationResult,
  GameEngine,
  GameResult,
  PlayerSeat,
} from '@playcircle/core';
import {
  CHESS_CLOCK_PRESETS,
  type ChessAction,
  type ChessColor,
  type ChessConfig,
  type ChessPlayerView,
  type ChessState,
} from './types.js';

function normalizePositionKey(fen: string): string {
  // Piece placement, active color, castling availability, en passant target
  return fen.split(' ').slice(0, 4).join(' ');
}

function parseHalfMoveClock(fen: string): number {
  const part = fen.split(' ')[4];
  const n = Number(part);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function hasSufficientMatingMaterial(chess: Chess, color: ChessColor): boolean {
  const board = chess.board();
  let minorCount = 0;
  for (const row of board) {
    for (const piece of row) {
      if (!piece || piece.color !== color) continue;
      if (piece.type === 'p' || piece.type === 'r' || piece.type === 'q') {
        return true;
      }
      if (piece.type === 'b' || piece.type === 'n') {
        minorCount += 1;
      }
    }
  }
  return minorCount >= 2;
}

function seatColor(state: ChessState, seatId: string): ChessColor | null {
  if (seatId === state.whiteSeatId) return 'w';
  if (seatId === state.blackSeatId) return 'b';
  return null;
}

function buildResult(
  state: ChessState,
  winnerColor: ChessColor | 'draw',
  reason: string,
  finishedAt: number,
): GameResult {
  const white = state.players.find((p) => p.seatId === state.whiteSeatId);
  const black = state.players.find((p) => p.seatId === state.blackSeatId);

  const placements =
    winnerColor === 'draw'
      ? [white, black]
          .filter((p): p is PlayerSeat => Boolean(p))
          .map((p) => ({ seatId: p.seatId, guestId: p.guestId, nickname: p.nickname, place: 1, score: 0.5 }))
      : [
          ...(winnerColor === 'w' ? [white, black] : [black, white])
            .filter((p): p is PlayerSeat => Boolean(p))
            .map((p, idx) => ({
              seatId: p.seatId,
              guestId: p.guestId,
              nickname: p.nickname,
              place: idx + 1,
              score: idx === 0 ? 1 : 0,
            })),
        ];

  return {
    matchId: state.matchId,
    gameId: 'chess',
    reason,
    finishedAt,
    durationMs: Math.max(0, finishedAt - state.startedAt),
    placements,
  };
}

export class ChessEngine
  implements GameEngine<ChessState, ChessAction, Partial<ChessConfig>, ChessPlayerView>
{
  readonly gameId = 'chess' as const;
  readonly rulesVersion = 1;

  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: Partial<ChessConfig>;
    nowMs: number;
  }): ChessState {
    if (params.players.length !== 2) {
      throw new Error('Chess requires exactly 2 players.');
    }
    const white = params.players[0];
    const black = params.players[1];
    if (!white || !black) {
      throw new Error('Chess requires both White and Black seats.');
    }

    const preset = params.config.clockPreset ?? '5+0';
    const timing = CHESS_CLOCK_PRESETS[preset];
    const chess = new Chess();
    const startFen = chess.fen();
    const posKey = normalizePositionKey(startFen);

    return {
      matchId: params.matchId,
      gameId: 'chess',
      rulesVersion: this.rulesVersion,
      version: 0,
      phase: 'playing',
      players: params.players,
      activeSeatId: white.seatId,
      startedAt: params.nowMs,
      updatedAt: params.nowMs,
      result: null,
      config: { clockPreset: preset },
      whiteSeatId: white.seatId,
      blackSeatId: black.seatId,
      fen: startFen,
      pgn: '',
      moveHistory: [],
      positionCounts: { [posKey]: 1 },
      halfMoveClock: 0,
      remainingMs: { w: timing.initialMs, b: timing.initialMs },
      lastMoveAtMs: params.nowMs,
      drawOfferedBySeatId: null,
      endReason: null,
    };
  }

  validateAction(state: ChessState, seatId: string, action: ChessAction): EngineValidationResult {
    if (state.phase !== 'playing') {
      return { ok: false, code: 'MATCH_FINISHED', message: 'Match has ended.' };
    }
    const myColor = seatColor(state, seatId);
    if (!myColor) {
      return { ok: false, code: 'ACCESS_DENIED', message: 'Seat is not part of this chess match.' };
    }

    if (action.type === 'RESIGN' || action.type === 'FLAG_TIMEOUT') {
      return { ok: true };
    }
    if (action.type === 'OFFER_DRAW') {
      return { ok: true };
    }
    if (action.type === 'RESPOND_DRAW') {
      if (!state.drawOfferedBySeatId || state.drawOfferedBySeatId === seatId) {
        return { ok: false, code: 'INVALID_ACTION', message: 'No draw offer pending for you.' };
      }
      return { ok: true };
    }
    if (action.type === 'CLAIM_DRAW') {
      if (state.activeSeatId !== seatId) {
        return { ok: false, code: 'WRONG_TURN', message: 'Claim draws on your own turn.' };
      }
      const posKey = normalizePositionKey(state.fen);
      const repCount = state.positionCounts[posKey] ?? 0;
      if (action.reason === 'threefold' && repCount < 3) {
        return { ok: false, code: 'ILLEGAL_ACTION', message: 'Threefold repetition has not occurred.' };
      }
      if (action.reason === 'fifty-move' && state.halfMoveClock < 100) {
        return { ok: false, code: 'ILLEGAL_ACTION', message: '50-move condition has not been reached.' };
      }
      return { ok: true };
    }

    if (state.activeSeatId !== seatId) {
      return { ok: false, code: 'WRONG_TURN', message: 'It is not your turn.' };
    }

    const chess = new Chess(state.fen);
    try {
      const move = chess.move({
        from: action.from,
        to: action.to,
        ...(action.promotion ? { promotion: action.promotion } : {}),
      });
      if (!move) {
        return { ok: false, code: 'ILLEGAL_ACTION', message: 'Illegal chess move.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, code: 'ILLEGAL_ACTION', message: 'Illegal chess move.' };
    }
  }

  getLegalActions(state: ChessState, seatId: string): readonly ChessAction[] {
    if (state.phase !== 'playing' || state.activeSeatId !== seatId) return [];
    const chess = new Chess(state.fen);
    return chess.moves({ verbose: true }).map((m) => ({
      type: 'MOVE' as const,
      from: m.from,
      to: m.to,
      ...(m.promotion ? { promotion: m.promotion as 'q' | 'r' | 'b' | 'n' } : {}),
    }));
  }

  applyAction(
    state: ChessState,
    seatId: string,
    action: ChessAction,
    nowMs: number,
  ): EngineOutcome<ChessState> {
    const check = this.validateAction(state, seatId, action);
    if (!check.ok) {
      return { ok: false, code: check.code ?? 'ILLEGAL_ACTION', message: check.message ?? 'Illegal action.' };
    }

    const myColor = seatColor(state, seatId) ?? 'w';
    const oppColor: ChessColor = myColor === 'w' ? 'b' : 'w';

    if (action.type === 'RESIGN') {
      const done: ChessState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        phase: 'finished',
        activeSeatId: null,
        endReason: 'RESIGNATION',
        drawOfferedBySeatId: null,
      };
      return {
        ok: true,
        state: { ...done, result: buildResult(done, oppColor, 'RESIGNATION', nowMs) },
        events: [],
      };
    }

    if (action.type === 'OFFER_DRAW') {
      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          drawOfferedBySeatId: seatId,
        },
        events: [],
      };
    }

    if (action.type === 'RESPOND_DRAW') {
      if (!action.accept) {
        return {
          ok: true,
          state: {
            ...state,
            version: state.version + 1,
            updatedAt: nowMs,
            drawOfferedBySeatId: null,
          },
          events: [],
        };
      }
      const done: ChessState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        phase: 'finished',
        activeSeatId: null,
        endReason: 'DRAW_AGREEMENT',
        drawOfferedBySeatId: null,
      };
      return {
        ok: true,
        state: { ...done, result: buildResult(done, 'draw', 'DRAW_AGREEMENT', nowMs) },
        events: [],
      };
    }

    if (action.type === 'CLAIM_DRAW') {
      const reason = action.reason === 'threefold' ? 'THREEFOLD_REPETITION' : 'FIFTY_MOVE_RULE';
      const done: ChessState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        phase: 'finished',
        activeSeatId: null,
        endReason: reason,
        drawOfferedBySeatId: null,
      };
      return {
        ok: true,
        state: { ...done, result: buildResult(done, 'draw', reason, nowMs) },
        events: [],
      };
    }

    if (action.type === 'FLAG_TIMEOUT') {
      const chess = new Chess(state.fen);
      const turn = chess.turn();
      const timedOutColor: ChessColor = turn;
      const otherColor: ChessColor = turn === 'w' ? 'b' : 'w';
      const currentRem = state.remainingMs[timedOutColor];
      const elapsed = Math.max(0, nowMs - state.lastMoveAtMs);
      if (currentRem === null || currentRem - elapsed > 0) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Clock has not expired yet.' };
      }
      // Mating material exception: draw if opponent cannot possibly mate
      const winner: ChessColor | 'draw' = hasSufficientMatingMaterial(chess, otherColor)
        ? otherColor
        : 'draw';
      const reason = winner === 'draw' ? 'TIMEOUT_INSUFFICIENT_MATERIAL' : 'TIMEOUT';
      const done: ChessState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        phase: 'finished',
        activeSeatId: null,
        endReason: reason,
        remainingMs: { ...state.remainingMs, [timedOutColor]: 0 },
      };
      return {
        ok: true,
        state: { ...done, result: buildResult(done, winner, reason, nowMs) },
        events: [],
      };
    }

    // MOVE with monotonic clock check
    const chess = new Chess(state.fen);
    const turnColor = chess.turn();
    const timing = CHESS_CLOCK_PRESETS[state.config.clockPreset];
    const currentRem = state.remainingMs[turnColor];
    const elapsed = Math.max(0, nowMs - state.lastMoveAtMs);

    if (currentRem !== null && elapsed >= currentRem) {
      // Equal deadline rule: arriving at or after deadline is a timeout
      const other: ChessColor = turnColor === 'w' ? 'b' : 'w';
      const winner: ChessColor | 'draw' = hasSufficientMatingMaterial(chess, other) ? other : 'draw';
      const reason = winner === 'draw' ? 'TIMEOUT_INSUFFICIENT_MATERIAL' : 'TIMEOUT';
      const done: ChessState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        phase: 'finished',
        activeSeatId: null,
        endReason: reason,
        remainingMs: { ...state.remainingMs, [turnColor]: 0 },
      };
      return {
        ok: true,
        state: { ...done, result: buildResult(done, winner, reason, nowMs) },
        events: [],
      };
    }

    const moved = chess.move({
      from: action.from,
      to: action.to,
      ...(action.promotion ? { promotion: action.promotion } : {}),
    });
    const nextFen = chess.fen();
    const posKey = normalizePositionKey(nextFen);
    const nextCount = (state.positionCounts[posKey] ?? 0) + 1;
    const nextHalfMove = parseHalfMoveClock(nextFen);
    const nextRem =
      currentRem !== null ? currentRem - elapsed + timing.incrementMs : null;

    const updatedHistory = [
      ...state.moveHistory,
      {
        ply: state.moveHistory.length + 1,
        color: turnColor,
        san: moved.san,
        from: moved.from,
        to: moved.to,
        ...(moved.promotion ? { promotion: moved.promotion as 'q' | 'r' | 'b' | 'n' } : {}),
        fenAfter: nextFen,
      },
    ];

    let finished = false;
    let endReason: string | null = null;
    let winner: ChessColor | 'draw' = 'draw';

    if (chess.isCheckmate()) {
      finished = true;
      endReason = 'CHECKMATE';
      winner = turnColor;
    } else if (chess.isStalemate()) {
      finished = true;
      endReason = 'STALEMATE';
      winner = 'draw';
    } else if (chess.isInsufficientMaterial()) {
      finished = true;
      endReason = 'DEAD_POSITION';
      winner = 'draw';
    } else if (nextCount >= 5) {
      // Automatic fivefold repetition
      finished = true;
      endReason = 'FIVEFOLD_REPETITION';
      winner = 'draw';
    } else if (nextHalfMove >= 150) {
      // Automatic 75-move rule
      finished = true;
      endReason = 'SEVENTY_FIVE_MOVE_RULE';
      winner = 'draw';
    }

    const nextActive = finished
      ? null
      : chess.turn() === 'w'
        ? state.whiteSeatId
        : state.blackSeatId;

    const draft: ChessState = {
      ...state,
      version: state.version + 1,
      updatedAt: nowMs,
      phase: finished ? 'finished' : 'playing',
      activeSeatId: nextActive,
      fen: nextFen,
      pgn: updatedHistory
        .map((m, idx) => (idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ${m.san}` : m.san))
        .join(' '),
      moveHistory: updatedHistory,
      positionCounts: { ...state.positionCounts, [posKey]: nextCount },
      halfMoveClock: nextHalfMove,
      remainingMs: { ...state.remainingMs, [turnColor]: nextRem },
      lastMoveAtMs: nowMs,
      drawOfferedBySeatId: null,
      endReason,
      result: null,
    };

    return {
      ok: true,
      state: finished ? { ...draft, result: buildResult(draft, winner, endReason ?? 'DRAW', nowMs) } : draft,
      events: [],
    };
  }

  getPlayerView(state: ChessState, seatId: string | null): ChessPlayerView {
    const chess = new Chess(state.fen);
    const posKey = normalizePositionKey(state.fen);
    const isMyTurn = state.phase === 'playing' && seatId !== null && state.activeSeatId === seatId;
    return {
      matchId: state.matchId,
      gameId: state.gameId,
      version: state.version,
      phase: state.phase,
      players: state.players,
      activeSeatId: state.activeSeatId,
      whiteSeatId: state.whiteSeatId,
      blackSeatId: state.blackSeatId,
      myColor: seatId ? seatColor(state, seatId) : null,
      turnColor: chess.turn(),
      fen: state.fen,
      pgn: state.pgn,
      inCheck: chess.inCheck(),
      moveHistory: state.moveHistory,
      remainingMs: state.remainingMs,
      drawOfferedBySeatId: state.drawOfferedBySeatId,
      canClaimThreefold: isMyTurn && (state.positionCounts[posKey] ?? 0) >= 3,
      canClaimFiftyMove: isMyTurn && state.halfMoveClock >= 100,
      legalMoves: isMyTurn
        ? chess.moves({ verbose: true }).map((m) => ({
            from: m.from,
            to: m.to,
            san: m.san,
            ...(m.promotion ? { promotion: m.promotion } : {}),
          }))
        : [],
      endReason: state.endReason,
      result: state.result,
    };
  }

  isGameOver(state: ChessState): boolean {
    return state.phase === 'finished';
  }

  calculateResult(state: ChessState): GameResult | null {
    return state.result;
  }

  serializeState(state: ChessState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): ChessState {
    return JSON.parse(serialized) as ChessState;
  }
}

export const chessEngine = new ChessEngine();
