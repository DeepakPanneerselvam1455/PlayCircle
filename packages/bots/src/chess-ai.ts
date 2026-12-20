import { Chess, type Move } from 'chess.js';
import type { RandomSource } from '@playcircle/core';
import type { ChessAction, ChessPlayerView } from '@playcircle/game-chess';

export type ChessBotLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const CHESS_LEVEL_LABELS: Readonly<Record<ChessBotLevel, string>> = {
  1: 'Beginner',
  2: 'Novice',
  3: 'Casual',
  4: 'Learner',
  5: 'Intermediate',
  6: 'Club',
  7: 'Skilled',
  8: 'Strong',
  9: 'Expert',
  10: 'Master',
};

const PIECE_VALUES: Readonly<Record<string, number>> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20_000,
};

// Standard piece-square tables from White's perspective (rank 8 at index 0 -> rank 1 at index 7).
const PST_PAWN: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_KNIGHT: readonly number[] = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_BISHOP: readonly number[] = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_ROOK: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const PST_QUEEN: readonly number[] = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_KING_MID: readonly number[] = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST_KING_END: readonly number[] = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

interface LevelConfig {
  readonly depth: number;
  readonly noiseCp: number;
  readonly usePst: boolean;
  readonly useQuiescence: boolean;
  readonly nodeBudget: number;
  readonly timeBudgetMs: number;
}

const LEVEL_CONFIGS: Readonly<Record<ChessBotLevel, LevelConfig>> = {
  1: { depth: 0, noiseCp: 450, usePst: false, useQuiescence: false, nodeBudget: 100, timeBudgetMs: 20 },
  2: { depth: 1, noiseCp: 280, usePst: false, useQuiescence: false, nodeBudget: 150, timeBudgetMs: 40 },
  3: { depth: 1, noiseCp: 160, usePst: true, useQuiescence: false, nodeBudget: 250, timeBudgetMs: 60 },
  4: { depth: 1, noiseCp: 90, usePst: true, useQuiescence: false, nodeBudget: 350, timeBudgetMs: 80 },
  5: { depth: 2, noiseCp: 45, usePst: true, useQuiescence: false, nodeBudget: 600, timeBudgetMs: 120 },
  6: { depth: 2, noiseCp: 18, usePst: true, useQuiescence: false, nodeBudget: 900, timeBudgetMs: 160 },
  7: { depth: 2, noiseCp: 6, usePst: true, useQuiescence: true, nodeBudget: 1_200, timeBudgetMs: 200 },
  8: { depth: 3, noiseCp: 2, usePst: true, useQuiescence: false, nodeBudget: 1_600, timeBudgetMs: 260 },
  9: { depth: 3, noiseCp: 0, usePst: true, useQuiescence: true, nodeBudget: 2_000, timeBudgetMs: 320 },
  10: { depth: 4, noiseCp: 0, usePst: true, useQuiescence: true, nodeBudget: 2_800, timeBudgetMs: 420 },
};

function pstBonus(type: string, color: 'w' | 'b', row: number, col: number, endgame: boolean): number {
  const idx = color === 'w' ? row * 8 + col : (7 - row) * 8 + col;
  switch (type) {
    case 'p':
      return PST_PAWN[idx] ?? 0;
    case 'n':
      return PST_KNIGHT[idx] ?? 0;
    case 'b':
      return PST_BISHOP[idx] ?? 0;
    case 'r':
      return PST_ROOK[idx] ?? 0;
    case 'q':
      return PST_QUEEN[idx] ?? 0;
    case 'k':
      return (endgame ? PST_KING_END[idx] : PST_KING_MID[idx]) ?? 0;
    default:
      return 0;
  }
}

function evaluatePosition(chess: Chess, usePst: boolean): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -100_000 : 100_000;
  }
  if (chess.isDraw()) return 0;

  const board = chess.board();
  let nonKingMaterial = 0;
  if (usePst) {
    for (let r = 0; r < 8; r += 1) {
      const row = board[r];
      if (!row) continue;
      for (let c = 0; c < 8; c += 1) {
        const piece = row[c];
        if (!piece || piece.type === 'k' || piece.type === 'p') continue;
        nonKingMaterial += PIECE_VALUES[piece.type] ?? 0;
      }
    }
  }
  const endgame = nonKingMaterial <= 2600;

  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    const row = board[r];
    if (!row) continue;
    for (let c = 0; c < 8; c += 1) {
      const piece = row[c];
      if (!piece) continue;
      const base = PIECE_VALUES[piece.type] ?? 0;
      const pos = usePst ? pstBonus(piece.type, piece.color, r, c, endgame) : 0;
      score += piece.color === 'w' ? base + pos : -(base + pos);
    }
  }
  return score;
}

function moveOrderScore(move: Move): number {
  let score = 0;
  if (move.captured) {
    const victim = PIECE_VALUES[move.captured] ?? 0;
    const attacker = PIECE_VALUES[move.piece] ?? 0;
    score += 10_000 + victim * 10 - attacker;
  }
  if (move.promotion) {
    score += 9_000 + (PIECE_VALUES[move.promotion] ?? 0);
  }
  if (move.san.includes('+')) score += 500;
  if (move.san.includes('#')) score += 100_000;
  return score;
}

interface SearchContext {
  nodes: number;
  readonly nodeBudget: number;
  readonly deadlineMs: number;
  readonly usePst: boolean;
  readonly useQuiescence: boolean;
}

function isBudgetExhausted(ctx: SearchContext): boolean {
  return ctx.nodes >= ctx.nodeBudget || Date.now() >= ctx.deadlineMs;
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext,
  depthLeft: number,
): number {
  ctx.nodes += 1;
  const standPat = evaluatePosition(chess, ctx.usePst);
  if (depthLeft <= 0 || isBudgetExhausted(ctx) || chess.isGameOver()) {
    return standPat;
  }

  let a = alpha;
  let b = beta;

  if (maximizing) {
    if (standPat >= b) return b;
    if (standPat > a) a = standPat;
  } else {
    if (standPat <= a) return a;
    if (standPat < b) b = standPat;
  }

  const tactical = chess
    .moves({ verbose: true })
    .filter((m) => Boolean(m.captured) || Boolean(m.promotion))
    .sort((x, y) => moveOrderScore(y) - moveOrderScore(x))
    .slice(0, 8);

  for (const move of tactical) {
    if (isBudgetExhausted(ctx)) break;
    chess.move(move);
    const score = quiescence(chess, a, b, !maximizing, ctx, depthLeft - 1);
    chess.undo();
    if (maximizing) {
      if (score >= b) return b;
      if (score > a) a = score;
    } else {
      if (score <= a) return a;
      if (score < b) b = score;
    }
  }

  return maximizing ? a : b;
}

function alphabeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext,
): number {
  ctx.nodes += 1;
  if (chess.isGameOver()) {
    const score = evaluatePosition(chess, ctx.usePst);
    // Prefer faster checkmates by slightly adjusting with remaining depth
    if (score > 50_000) return score + depth;
    if (score < -50_000) return score - depth;
    return score;
  }
  if (depth <= 0 || isBudgetExhausted(ctx)) {
    if (ctx.useQuiescence && !isBudgetExhausted(ctx)) {
      return quiescence(chess, alpha, beta, maximizing, ctx, 1);
    }
    return evaluatePosition(chess, ctx.usePst);
  }

  const moves = chess.moves({ verbose: true }).sort((x, y) => moveOrderScore(y) - moveOrderScore(x));
  let a = alpha;
  let b = beta;

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      if (isBudgetExhausted(ctx)) break;
      chess.move(move);
      const val = alphabeta(chess, depth - 1, a, b, false, ctx);
      chess.undo();
      if (val > best) best = val;
      if (best > a) a = best;
      if (a >= b) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      if (isBudgetExhausted(ctx)) break;
      chess.move(move);
      const val = alphabeta(chess, depth - 1, a, b, true, ctx);
      chess.undo();
      if (val < best) best = val;
      if (best < b) b = best;
      if (a >= b) break;
    }
    return best;
  }
}

export function clampChessLevel(level: number): ChessBotLevel {
  const n = Math.round(level);
  if (n <= 1) return 1;
  if (n >= 10) return 10;
  return n as ChessBotLevel;
}

/**
 * Pure local 10-level Chess AI using piece-square tables, move ordering,
 * alpha-beta pruning, and quiescence capture search (levels 9–10).
 * Runs 100% offline/LAN/online with ₹0 cost and zero external APIs.
 */
export function chooseChessBotActionByLevel(
  view: ChessPlayerView,
  rawLevel: ChessBotLevel,
  rng: RandomSource,
): ChessAction | null {
  if (view.phase !== 'playing' || view.legalMoves.length === 0) return null;

  const level = clampChessLevel(rawLevel);
  const cfg = LEVEL_CONFIGS[level];

  // Level 1: mostly random with a mild bias toward captures
  if (level === 1) {
    const captures = view.legalMoves.filter((m) => m.san.includes('x'));
    if (captures.length > 0 && rng.nextInt(0, 99) < 35) {
      const picked = captures[rng.nextInt(0, captures.length - 1)];
      if (picked) {
        return {
          type: 'MOVE',
          from: picked.from,
          to: picked.to,
          ...(picked.promotion ? { promotion: 'q' } : {}),
        };
      }
    }
    const picked = view.legalMoves[rng.nextInt(0, view.legalMoves.length - 1)];
    if (!picked) return null;
    return {
      type: 'MOVE',
      from: picked.from,
      to: picked.to,
      ...(picked.promotion ? { promotion: 'q' } : {}),
    };
  }

  // Immediate checkmate-in-1 shortcut (levels 2+)
  const mateInOne = view.legalMoves.find((m) => m.san.includes('#'));
  if (mateInOne) {
    return {
      type: 'MOVE',
      from: mateInOne.from,
      to: mateInOne.to,
      ...(mateInOne.promotion ? { promotion: 'q' } : {}),
    };
  }

  const chess = new Chess(view.fen);
  const maximizing = chess.turn() === 'w';
  const moves = chess.moves({ verbose: true }).sort((x, y) => moveOrderScore(y) - moveOrderScore(x));

  const ctx: SearchContext = {
    nodes: 0,
    nodeBudget: cfg.nodeBudget,
    deadlineMs: Date.now() + cfg.timeBudgetMs,
    usePst: cfg.usePst,
    useQuiescence: cfg.useQuiescence,
  };

  let bestMove: Move | undefined = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const candidate of moves) {
    if (isBudgetExhausted(ctx) && bestMove) break;
    chess.move(candidate);
    let score = alphabeta(chess, Math.max(0, cfg.depth - 1), -Infinity, Infinity, !maximizing, ctx);
    chess.undo();

    // Always prefer an immediate checkmate regardless of noise
    if (cfg.noiseCp > 0 && Math.abs(score) < 50_000) {
      const jitter = rng.nextInt(-cfg.noiseCp, cfg.noiseCp);
      score += jitter;
    }

    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = candidate;
    }
  }

  if (!bestMove) return null;
  return {
    type: 'MOVE',
    from: bestMove.from,
    to: bestMove.to,
    ...(bestMove.promotion ? { promotion: 'q' } : {}),
  };
}
