import type { RandomSource } from '@playcircle/core';
import type { PrismAction, PrismColor, PrismPlayerView } from '@playcircle/game-cards';
import type { ChessAction, ChessPlayerView } from '@playcircle/game-chess';
import {
  FINISHED_PROGRESS,
  SAFE_OUTER_SQUARES,
  toOuterSquare,
  type LudoAction,
  type LudoPlayerView,
} from '@playcircle/game-ludo';
import type { SnakesAction, SnakesPlayerView } from '@playcircle/game-snakes-ladders';
import {
  CHESS_LEVEL_LABELS,
  chooseChessBotActionByLevel,
  clampChessLevel,
  type ChessBotLevel,
} from './chess-ai.js';

export { CHESS_LEVEL_LABELS, chooseChessBotActionByLevel, clampChessLevel, type ChessBotLevel };
export type BotDifficulty = 'easy' | 'medium' | 'hard';

/** Snakes and Ladders has no strategic choice; bot uses the same fair authoritative roll. */
export function chooseSnakesBotAction(
  view: SnakesPlayerView,
  resolvedRoll: number,
): SnakesAction | null {
  if (!view.legalActions.includes('ROLL_DICE')) return null;
  return { type: 'ROLL_DICE', resolvedRoll };
}

export function chooseLudoBotAction(
  view: LudoPlayerView,
  seatId: string,
  difficulty: BotDifficulty,
  rng: RandomSource,
  resolvedRoll: number = 1,
): LudoAction | null {
  if (view.canRoll) {
    return { type: 'ROLL_DICE', resolvedRoll };
  }
  const legal = view.legalTokenIndices;
  if (legal.length === 0) return null;
  if (difficulty === 'easy' || view.pendingRoll === null) {
    const idx = legal[rng.nextInt(0, legal.length - 1)];
    return idx !== undefined ? { type: 'MOVE_TOKEN', tokenIndex: idx } : null;
  }

  const self = view.board.find((b) => b.seatId === seatId);
  if (!self) return null;
  const roll = view.pendingRoll;

  let bestIndex = legal[0] ?? 0;
  let bestScore = -Infinity;

  for (const tokenIndex of legal) {
    const token = self.tokens.find((t) => t.tokenIndex === tokenIndex);
    if (!token) continue;
    const toProgress = token.progress === -1 ? 0 : token.progress + roll;
    let score = toProgress;

    if (token.progress === -1) score += 20; // Getting out of yard is strong
    if (toProgress === FINISHED_PROGRESS) score += 100; // Reaching home wins priority

    const targetOuter = toOuterSquare(self.startIndex, toProgress);
    if (targetOuter !== null) {
      if (SAFE_OUTER_SQUARES.has(targetOuter) && difficulty === 'hard') {
        score += 18;
      }
      if (!SAFE_OUTER_SQUARES.has(targetOuter)) {
        for (const opp of view.board) {
          if (opp.seatId === seatId) continue;
          const captures = opp.tokens.some(
            (t) => toOuterSquare(opp.startIndex, t.progress) === targetOuter,
          );
          if (captures) score += difficulty === 'hard' ? 60 : 40;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIndex = tokenIndex;
    }
  }

  return { type: 'MOVE_TOKEN', tokenIndex: bestIndex };
}

const PRISM_COLOR_LIST: readonly PrismColor[] = ['crimson', 'cobalt', 'jade', 'gold'];

function choosePreferredColor(view: PrismPlayerView): PrismColor {
  const counts: Record<PrismColor, number> = { crimson: 0, cobalt: 0, jade: 0, gold: 0 };
  for (const card of view.myHand) {
    if (card.color !== 'prism') {
      counts[card.color] += 1;
    }
  }
  let best: PrismColor = 'crimson';
  for (const c of PRISM_COLOR_LIST) {
    if (counts[c] > counts[best]) best = c;
  }
  return best;
}

/** Strict fair bot: inspects ONLY `PrismPlayerView` (own hand + public discard + opponent counts). */
export function chooseCardsBotAction(
  view: PrismPlayerView,
  difficulty: BotDifficulty,
  rng: RandomSource,
): PrismAction | null {
  if (view.phase !== 'playing') return null;

  if (view.pendingChallengeTargetSeatId !== null) {
    return { type: 'RESOLVE_CHALLENGE', challenge: difficulty === 'hard' && rng.nextInt(0, 1) === 1 };
  }

  const playableIds = view.playableCardIds;
  if (playableIds.length === 0) {
    return view.canDraw ? { type: 'DRAW_CARD' } : null;
  }

  const playableCards = view.myHand.filter((c) => playableIds.includes(c.id));
  if (difficulty === 'easy') {
    const picked = playableCards[rng.nextInt(0, playableCards.length - 1)];
    if (!picked) return { type: 'DRAW_CARD' };
    return {
      type: 'PLAY_CARD',
      cardId: picked.id,
      ...(picked.color === 'prism' ? { chosenColor: PRISM_COLOR_LIST[rng.nextInt(0, 3)] ?? 'crimson' } : {}),
    };
  }

  const preferredColor = choosePreferredColor(view);
  const minOppCount = Math.min(...Object.values(view.opponentCounts), 99);

  const scored = playableCards.map((card) => {
    let score = card.pointValue;
    if (card.color === preferredColor) score += 10;
    if (card.color === 'prism') score -= difficulty === 'hard' && minOppCount > 2 ? 12 : -15;
    if (card.drawValue > 0 && minOppCount <= 2) score += 35;
    return { card, score };
  });
  scored.sort((a, b) => b.score - a.score);

  const best = scored[0]?.card;
  if (!best) return { type: 'DRAW_CARD' };
  return {
    type: 'PLAY_CARD',
    cardId: best.id,
    ...(best.color === 'prism' ? { chosenColor: preferredColor } : {}),
  };
}

/** Pure-TS bounded minimax Chess bot (no GPL Stockfish dependency bundled). */
export function chooseChessBotAction(
  view: ChessPlayerView,
  difficulty: BotDifficulty,
  rng: RandomSource,
): ChessAction | null {
  const level: ChessBotLevel = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 5 : 8;
  return chooseChessBotActionByLevel(view, level, rng);
}
