import {
  createSecureRandomSource,
  fisherYatesShuffle,
  type EngineOutcome,
  type EngineValidationResult,
  type GameEngine,
  type GameResult,
  type PlayerSeat,
  type RandomSource,
} from '@playcircle/core';
import { PRISM_COLORS, createPrismDeck, isCardPlayable } from './deck.js';
import type {
  PrismAction,
  PrismCard,
  PrismColor,
  PrismConfig,
  PrismPlayerView,
  PrismState,
} from './types.js';

function getActiveSeats(state: PrismState): PlayerSeat[] {
  const elim = new Set(state.eliminatedSeatIds);
  return state.players.filter((p) => !elim.has(p.seatId));
}

function advanceSeatId(
  state: PrismState,
  fromSeatId: string,
  steps: number = 1,
  directionOverride?: 1 | -1,
): string | null {
  const alive = getActiveSeats(state);
  if (alive.length === 0) return null;
  const idx = alive.findIndex((p) => p.seatId === fromSeatId);
  if (idx === -1) return alive[0]?.seatId ?? null;
  const dir = directionOverride ?? state.direction;
  const nextIdx = (idx + dir * steps + alive.length * 4) % alive.length;
  return alive[nextIdx]?.seatId ?? null;
}

function drawFromPile(
  drawPile: readonly PrismCard[],
  discardPile: readonly PrismCard[],
  count: number,
  rng: RandomSource,
): { drawn: PrismCard[]; drawPile: PrismCard[]; discardPile: PrismCard[] } {
  let draw = [...drawPile];
  let discard = [...discardPile];
  const drawn: PrismCard[] = [];

  for (let i = 0; i < count; i += 1) {
    if (draw.length === 0) {
      if (discard.length <= 1) break;
      const top = discard.pop();
      draw = fisherYatesShuffle(discard, rng);
      discard = top ? [top] : [];
    }
    const card = draw.pop();
    if (card) drawn.push(card);
  }

  return { drawn, drawPile: draw, discardPile: discard };
}

function computeResult(state: PrismState, winnerSeatId: string | null, finishedAt: number): GameResult {
  const alive = getActiveSeats(state);
  const winnerScore = alive.reduce((sum, p) => {
    if (p.seatId === winnerSeatId) return sum;
    return sum + (state.hands[p.seatId] ?? []).reduce((s, c) => s + c.pointValue, 0);
  }, 0);

  const ordered = [...state.players].sort((a, b) => {
    if (a.seatId === winnerSeatId) return -1;
    if (b.seatId === winnerSeatId) return 1;
    const aElim = state.eliminatedSeatIds.includes(a.seatId) ? 1 : 0;
    const bElim = state.eliminatedSeatIds.includes(b.seatId) ? 1 : 0;
    if (aElim !== bElim) return aElim - bElim;
    return (state.hands[a.seatId]?.length ?? 0) - (state.hands[b.seatId]?.length ?? 0);
  });

  return {
    matchId: state.matchId,
    gameId: state.gameId,
    reason: winnerSeatId ? 'WIN' : 'DRAW',
    finishedAt,
    durationMs: Math.max(0, finishedAt - state.startedAt),
    placements: ordered.map((p, idx) => ({
      seatId: p.seatId,
      guestId: p.guestId,
      nickname: p.nickname,
      place: idx + 1,
      score: p.seatId === winnerSeatId ? winnerScore : 0,
    })),
  };
}

export class PrismCardsEngine
  implements GameEngine<PrismState, PrismAction, Partial<PrismConfig>, PrismPlayerView>
{
  readonly gameId: 'cards-classic' | 'cards-extreme';
  readonly rulesVersion = 1;
  private readonly variant: 'classic' | 'extreme';
  private readonly rng: RandomSource;

  constructor(variant: 'classic' | 'extreme', rng: RandomSource = createSecureRandomSource()) {
    this.variant = variant;
    this.gameId = variant === 'classic' ? 'cards-classic' : 'cards-extreme';
    this.rng = rng;
  }

  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: Partial<PrismConfig>;
    nowMs: number;
  }): PrismState {
    if (params.players.length < 2 || params.players.length > 6) {
      throw new Error('Prism Cards requires 2 to 6 players.');
    }

    const config: PrismConfig = {
      variant: this.variant,
      challengePolicy: params.config.challengePolicy ?? 'casual',
      startingHandSize: params.config.startingHandSize ?? 7,
      eliminationThreshold: params.config.eliminationThreshold ?? 25,
      handSwapEnabled: params.config.handSwapEnabled ?? this.variant === 'extreme',
    };

    const drawPile = createPrismDeck(this.variant, this.rng);
    const hands: Record<string, PrismCard[]> = {};
    for (const p of params.players) {
      const dealt: PrismCard[] = [];
      for (let i = 0; i < config.startingHandSize; i += 1) {
        const c = drawPile.pop();
        if (c) dealt.push(c);
      }
      hands[p.seatId] = dealt;
    }

    // Flip first non-prism card for opening discard
    let openingIndex = drawPile.findIndex((c) => c.color !== 'prism' && c.drawValue === 0);
    if (openingIndex === -1) openingIndex = drawPile.length - 1;
    const [opening] = drawPile.splice(openingIndex, 1);
    const discardPile = opening ? [opening] : [];
    const activeColor: PrismColor =
      opening && opening.color !== 'prism' ? opening.color : PRISM_COLORS[0] ?? 'crimson';

    return {
      matchId: params.matchId,
      gameId: this.gameId,
      rulesVersion: this.rulesVersion,
      version: 0,
      phase: 'playing',
      players: params.players,
      activeSeatId: params.players[0]?.seatId ?? null,
      startedAt: params.nowMs,
      updatedAt: params.nowMs,
      result: null,
      config,
      drawPile,
      discardPile,
      hands,
      eliminatedSeatIds: [],
      activeColor,
      direction: 1,
      pendingDrawPenalty: 0,
      lastCardCalledBy: {},
      pendingChallenge: null,
      lastActionSummary: opening ? `Opening card: ${opening.color} ${opening.symbol}` : 'Match started.',
    };
  }

  validateAction(state: PrismState, seatId: string, action: PrismAction): EngineValidationResult {
    if (state.phase !== 'playing') {
      return { ok: false, code: 'MATCH_FINISHED', message: 'Match is over.' };
    }
    if (state.eliminatedSeatIds.includes(seatId)) {
      return { ok: false, code: 'FORBIDDEN', message: 'Eliminated players cannot act.' };
    }
    if (action.type === 'CALL_LAST' || action.type === 'CATCH_LAST') {
      return { ok: true };
    }
    if (action.type === 'RESOLVE_CHALLENGE') {
      if (!state.pendingChallenge || state.pendingChallenge.targetSeatId !== seatId) {
        return { ok: false, code: 'FORBIDDEN', message: 'No challenge awaiting your decision.' };
      }
      return { ok: true };
    }
    if (state.pendingChallenge) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Resolve the pending challenge first.' };
    }
    if (state.activeSeatId !== seatId) {
      return { ok: false, code: 'WRONG_TURN', message: 'It is not your turn.' };
    }
    if (action.type === 'DRAW_CARD') {
      return { ok: true };
    }

    const hand = state.hands[seatId] ?? [];
    const card = hand.find((c) => c.id === action.cardId);
    if (!card) {
      return { ok: false, code: 'ILLEGAL_ACTION', message: 'Card is not in your hand.' };
    }
    const topDiscard = state.discardPile[state.discardPile.length - 1] ?? null;
    if (
      !isCardPlayable({
        card,
        topDiscard,
        activeColor: state.activeColor,
        pendingDrawPenalty: state.pendingDrawPenalty,
        variant: this.variant,
      })
    ) {
      return { ok: false, code: 'ILLEGAL_ACTION', message: 'That card cannot be played now.' };
    }
    // Strict policy forbids playing PRISM_DRAW_4 when holding active color
    if (
      this.variant === 'classic' &&
      state.config.challengePolicy === 'strict' &&
      card.symbol === 'PRISM_DRAW_4' &&
      hand.some((c) => c.id !== card.id && c.color === state.activeColor)
    ) {
      return {
        ok: false,
        code: 'ILLEGAL_ACTION',
        message: 'Strict mode: cannot play Prism +4 while holding the active colour.',
      };
    }
    return { ok: true };
  }

  getLegalActions(state: PrismState, seatId: string): readonly PrismAction[] {
    if (state.phase !== 'playing' || state.activeSeatId !== seatId) return [];
    if (state.pendingChallenge) {
      return state.pendingChallenge.targetSeatId === seatId
        ? [{ type: 'RESOLVE_CHALLENGE', challenge: true }, { type: 'RESOLVE_CHALLENGE', challenge: false }]
        : [];
    }
    const hand = state.hands[seatId] ?? [];
    const top = state.discardPile[state.discardPile.length - 1] ?? null;
    const plays: PrismAction[] = hand
      .filter((c) =>
        isCardPlayable({
          card: c,
          topDiscard: top,
          activeColor: state.activeColor,
          pendingDrawPenalty: state.pendingDrawPenalty,
          variant: this.variant,
        }),
      )
      .map((c) => ({
        type: 'PLAY_CARD' as const,
        cardId: c.id,
        ...(c.color === 'prism' ? { chosenColor: state.activeColor } : {}),
      }));
    plays.push({ type: 'DRAW_CARD' });
    return plays;
  }

  applyAction(
    state: PrismState,
    seatId: string,
    action: PrismAction,
    nowMs: number,
  ): EngineOutcome<PrismState> {
    const check = this.validateAction(state, seatId, action);
    if (!check.ok) {
      return { ok: false, code: check.code ?? 'ILLEGAL_ACTION', message: check.message ?? 'Illegal move.' };
    }

    if (action.type === 'CALL_LAST') {
      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          lastCardCalledBy: { ...state.lastCardCalledBy, [seatId]: true },
          lastActionSummary: 'Called Last Card!',
        },
        events: [],
      };
    }

    if (action.type === 'CATCH_LAST') {
      const targetHand = state.hands[action.targetSeatId] ?? [];
      if (targetHand.length !== 1 || state.lastCardCalledBy[action.targetSeatId]) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Player is not catchable.' };
      }
      const drawRes = drawFromPile(state.drawPile, state.discardPile, 2, this.rng);
      const nextHands = {
        ...state.hands,
        [action.targetSeatId]: [...targetHand, ...drawRes.drawn],
      };
      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          drawPile: drawRes.drawPile,
          discardPile: drawRes.discardPile,
          hands: nextHands,
          lastActionSummary: 'Caught missing Last Card call (+2 cards).',
        },
        events: [],
      };
    }

    if (action.type === 'RESOLVE_CHALLENGE' && state.pendingChallenge) {
      const ch = state.pendingChallenge;
      let drawPile = [...state.drawPile];
      let discardPile = [...state.discardPile];
      const nextHands: Record<string, PrismCard[]> = {};
      for (const [k, v] of Object.entries(state.hands)) nextHands[k] = [...v];

      let summary = '';
      if (!action.challenge) {
        const res = drawFromPile(drawPile, discardPile, ch.penaltyCount, this.rng);
        drawPile = res.drawPile;
        discardPile = res.discardPile;
        nextHands[ch.targetSeatId] = [...(nextHands[ch.targetSeatId] ?? []), ...res.drawn];
        summary = `Accepted Prism +${ch.penaltyCount} penalty.`;
      } else if (ch.offenderHadPriorColor) {
        const res = drawFromPile(drawPile, discardPile, ch.penaltyCount, this.rng);
        drawPile = res.drawPile;
        discardPile = res.discardPile;
        nextHands[ch.playedBySeatId] = [...(nextHands[ch.playedBySeatId] ?? []), ...res.drawn];
        summary = `Challenge succeeded! Offender drew ${ch.penaltyCount} cards.`;
      } else {
        const res = drawFromPile(drawPile, discardPile, ch.penaltyCount + 2, this.rng);
        drawPile = res.drawPile;
        discardPile = res.discardPile;
        nextHands[ch.targetSeatId] = [...(nextHands[ch.targetSeatId] ?? []), ...res.drawn];
        summary = `Challenge failed! Challenger drew ${ch.penaltyCount + 2} cards.`;
      }

      // Check victory after challenge resolution
      const offenderEmpty = (nextHands[ch.playedBySeatId]?.length ?? 0) === 0;
      const nextState: PrismState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        drawPile,
        discardPile,
        hands: nextHands,
        pendingChallenge: null,
        pendingDrawPenalty: 0,
        activeSeatId: offenderEmpty ? null : advanceSeatId(state, ch.targetSeatId, 1),
        phase: offenderEmpty ? 'finished' : 'playing',
        lastActionSummary: summary,
        result: null,
      };
      return {
        ok: true,
        state: offenderEmpty
          ? { ...nextState, result: computeResult(nextState, ch.playedBySeatId, nowMs) }
          : nextState,
        events: [],
      };
    }

    if (action.type === 'DRAW_CARD') {
      const drawCount = state.pendingDrawPenalty > 0 ? state.pendingDrawPenalty : 1;
      const drawRes = drawFromPile(state.drawPile, state.discardPile, drawCount, this.rng);
      const updatedHand = [...(state.hands[seatId] ?? []), ...drawRes.drawn];
      const nextHands = { ...state.hands, [seatId]: updatedHand };

      let nextElim = [...state.eliminatedSeatIds];
      if (this.variant === 'extreme' && updatedHand.length >= state.config.eliminationThreshold) {
        nextElim = [...nextElim, seatId];
      }

      const aliveAfter = state.players.filter((p) => !nextElim.includes(p.seatId));
      const soleWinner = aliveAfter.length === 1 ? aliveAfter[0]?.seatId ?? null : null;

      const draft: PrismState = {
        ...state,
        version: state.version + 1,
        updatedAt: nowMs,
        drawPile: drawRes.drawPile,
        discardPile: drawRes.discardPile,
        hands: nextHands,
        eliminatedSeatIds: nextElim,
        pendingDrawPenalty: 0,
        lastCardCalledBy: { ...state.lastCardCalledBy, [seatId]: false },
        activeSeatId: soleWinner ? null : advanceSeatId({ ...state, eliminatedSeatIds: nextElim }, seatId, 1),
        phase: soleWinner ? 'finished' : 'playing',
        lastActionSummary:
          state.pendingDrawPenalty > 0
            ? `Drew ${drawCount} penalty cards.`
            : `Drew 1 card.`,
        result: null,
      };
      return {
        ok: true,
        state: soleWinner ? { ...draft, result: computeResult(draft, soleWinner, nowMs) } : draft,
        events: [],
      };
    }

    // PLAY_CARD
    if (action.type !== 'PLAY_CARD') {
      return { ok: false, code: 'INVALID_ACTION', message: 'Expected PLAY_CARD action.' };
    }
    const hand = [...(state.hands[seatId] ?? [])];
    const cardIdx = hand.findIndex((c) => c.id === action.cardId);
    const [played] = hand.splice(cardIdx, 1);
    if (!played) {
      return { ok: false, code: 'ILLEGAL_ACTION', message: 'Card not found.' };
    }

    const priorColor = state.activeColor;
    const hadPriorColor = hand.some((c) => c.color === priorColor);
    let nextDiscard = [...state.discardPile, played];
    let nextDraw = [...state.drawPile];
    const nextHands: Record<string, PrismCard[]> = {};
    for (const [k, v] of Object.entries(state.hands)) nextHands[k] = [...v];
    nextHands[seatId] = hand;

    const nextActiveColor: PrismColor =
      played.color === 'prism' ? (action.chosenColor ?? state.activeColor) : played.color;
    let nextDirection: 1 | -1 = state.direction;
    let nextPenalty = state.pendingDrawPenalty;
    let skipSteps = 1;
    let nextElim = [...state.eliminatedSeatIds];
    let summary = `Played ${played.color} ${played.symbol}`;

    // Extreme: PURGE_COLOR removes matching colour cards from hand underneath discard
    if (played.symbol === 'PURGE_COLOR' && played.color !== 'prism') {
      const purged = hand.filter((c) => c.color === played.color);
      nextHands[seatId] = hand.filter((c) => c.color !== played.color);
      nextDiscard = [...purged, ...nextDiscard];
      summary = `Purged ${purged.length} ${played.color} card(s).`;
    }

    if (played.symbol === 'FLIP' || played.symbol === 'FLIP_DRAW_4') {
      nextDirection = state.direction === 1 ? -1 : 1;
      if (getActiveSeats(state).length === 2 && played.symbol === 'FLIP') {
        skipSteps = 2;
      }
    }

    if (played.symbol === 'HOLD') {
      skipSteps = 2;
    }

    if (played.symbol === 'HOLD_ALL') {
      skipSteps = 0; // Same player gets another turn
    }

    // Extreme hand swap / rotate
    if (state.config.handSwapEnabled && played.symbol === '7' && action.swapTargetSeatId) {
      const target = nextHands[action.swapTargetSeatId];
      const self = nextHands[seatId];
      if (target && self && action.swapTargetSeatId !== seatId) {
        nextHands[seatId] = target;
        nextHands[action.swapTargetSeatId] = self;
        summary = 'Swapped hands!';
      }
    }
    if (state.config.handSwapEnabled && played.symbol === '0') {
      const alive = getActiveSeats(state);
      const snapshotHands = alive.map((p) => nextHands[p.seatId] ?? []);
      alive.forEach((p, idx) => {
        const srcIdx = (idx - nextDirection + alive.length) % alive.length;
        nextHands[p.seatId] = snapshotHands[srcIdx] ?? [];
      });
      summary = 'Rotated all hands!';
    }

    // Classic PRISM_DRAW_4 casual challenge
    if (
      this.variant === 'classic' &&
      played.symbol === 'PRISM_DRAW_4' &&
      state.config.challengePolicy === 'casual'
    ) {
      const targetSeatId = advanceSeatId(state, seatId, 1, nextDirection);
      if (targetSeatId) {
        return {
          ok: true,
          state: {
            ...state,
            version: state.version + 1,
            updatedAt: nowMs,
            drawPile: nextDraw,
            discardPile: nextDiscard,
            hands: nextHands,
            activeColor: nextActiveColor,
            direction: nextDirection,
            pendingDrawPenalty: 4,
            activeSeatId: targetSeatId,
            pendingChallenge: {
              playedBySeatId: seatId,
              targetSeatId,
              priorColor,
              offenderHadPriorColor: hadPriorColor,
              penaltyCount: 4,
            },
            lastActionSummary: `Played Prism +4 (${nextActiveColor}). Awaiting challenge decision.`,
          },
          events: [],
        };
      }
    }

    // Draw penalties (stack in Extreme, settle immediately in Classic)
    if (played.drawValue > 0) {
      if (this.variant === 'extreme') {
        nextPenalty += played.drawValue;
        summary = `Stacked penalty to +${nextPenalty}!`;
      } else {
        const target = advanceSeatId(state, seatId, 1, nextDirection);
        if (target) {
          const res = drawFromPile(nextDraw, nextDiscard, played.drawValue, this.rng);
          nextDraw = res.drawPile;
          nextDiscard = res.discardPile;
          nextHands[target] = [...(nextHands[target] ?? []), ...res.drawn];
          skipSteps = 2;
        }
      }
    }

    // Extreme ROULETTE: next player draws until finding chosen color
    if (played.symbol === 'ROULETTE') {
      const target = advanceSeatId(state, seatId, 1, nextDirection);
      if (target) {
        let safety = 0;
        const collected: PrismCard[] = [];
        while (safety < 160) {
          safety += 1;
          const res = drawFromPile(nextDraw, nextDiscard, 1, this.rng);
          nextDraw = res.drawPile;
          nextDiscard = res.discardPile;
          const got = res.drawn[0];
          if (!got) break;
          collected.push(got);
          if (got.color === nextActiveColor) break;
        }
        nextHands[target] = [...(nextHands[target] ?? []), ...collected];
        if (
          this.variant === 'extreme' &&
          (nextHands[target]?.length ?? 0) >= state.config.eliminationThreshold
        ) {
          nextElim = [...nextElim, target];
        }
        skipSteps = 2;
        summary = `Roulette! Drew ${collected.length} card(s) until ${nextActiveColor}.`;
      }
    }

    const emptiedHand = (nextHands[seatId]?.length ?? 0) === 0;
    const aliveAfter = state.players.filter((p) => !nextElim.includes(p.seatId));
    const winner = emptiedHand
      ? seatId
      : aliveAfter.length === 1
        ? aliveAfter[0]?.seatId ?? null
        : null;

    const draft: PrismState = {
      ...state,
      version: state.version + 1,
      updatedAt: nowMs,
      drawPile: nextDraw,
      discardPile: nextDiscard,
      hands: nextHands,
      eliminatedSeatIds: nextElim,
      activeColor: nextActiveColor,
      direction: nextDirection,
      pendingDrawPenalty: nextPenalty,
      lastCardCalledBy: {
        ...state.lastCardCalledBy,
        [seatId]: (nextHands[seatId]?.length ?? 0) === 1 ? Boolean(state.lastCardCalledBy[seatId]) : false,
      },
      activeSeatId: winner
        ? null
        : advanceSeatId({ ...state, eliminatedSeatIds: nextElim }, seatId, skipSteps, nextDirection),
      phase: winner ? 'finished' : 'playing',
      lastActionSummary: summary,
      result: null,
    };

    return {
      ok: true,
      state: winner ? { ...draft, result: computeResult(draft, winner, nowMs) } : draft,
      events: [],
    };
  }

  getPlayerView(state: PrismState, seatId: string | null): PrismPlayerView {
    const myHand = seatId ? (state.hands[seatId] ?? []) : [];
    const opponentCounts: Record<string, number> = {};
    for (const p of state.players) {
      if (p.seatId !== seatId) {
        opponentCounts[p.seatId] = state.hands[p.seatId]?.length ?? 0;
      }
    }
    const topDiscard = state.discardPile[state.discardPile.length - 1] ?? null;
    const isMyTurn = state.phase === 'playing' && seatId !== null && state.activeSeatId === seatId && !state.pendingChallenge;

    return {
      matchId: state.matchId,
      gameId: state.gameId,
      version: state.version,
      phase: state.phase,
      players: state.players,
      activeSeatId: state.activeSeatId,
      config: state.config,
      activeColor: state.activeColor,
      direction: state.direction,
      topDiscard,
      drawPileCount: state.drawPile.length,
      discardPileCount: state.discardPile.length,
      pendingDrawPenalty: state.pendingDrawPenalty,
      myHand,
      opponentCounts,
      eliminatedSeatIds: state.eliminatedSeatIds,
      pendingChallengeTargetSeatId: state.pendingChallenge?.targetSeatId ?? null,
      playableCardIds: isMyTurn
        ? myHand
            .filter((c) =>
              isCardPlayable({
                card: c,
                topDiscard,
                activeColor: state.activeColor,
                pendingDrawPenalty: state.pendingDrawPenalty,
                variant: this.variant,
              }),
            )
            .map((c) => c.id)
        : [],
      canDraw: isMyTurn,
      lastActionSummary: state.lastActionSummary,
      result: state.result,
    };
  }

  isGameOver(state: PrismState): boolean {
    return state.phase === 'finished';
  }

  calculateResult(state: PrismState): GameResult | null {
    return state.result;
  }

  serializeState(state: PrismState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): PrismState {
    return JSON.parse(serialized) as PrismState;
  }
}

export const classicCardsEngine = new PrismCardsEngine('classic');
export const extremeCardsEngine = new PrismCardsEngine('extreme');
