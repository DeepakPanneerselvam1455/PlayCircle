import { fisherYatesShuffle, type RandomSource } from '@playcircle/core';
import type { CardColor, CardSymbol, CardVariant, PrismCard, PrismColor } from './types.js';

export const PRISM_COLORS: readonly PrismColor[] = ['crimson', 'cobalt', 'jade', 'gold'];

function makeCard(
  counter: { n: number },
  color: CardColor,
  symbol: CardSymbol,
  pointValue: number,
  drawValue: number = 0,
): PrismCard {
  counter.n += 1;
  return {
    id: `c-${counter.n}`,
    color,
    symbol,
    pointValue,
    drawValue,
  };
}

export function createPrismDeck(variant: CardVariant, rng: RandomSource): PrismCard[] {
  const counter = { n: 0 };
  const deck: PrismCard[] = [];

  if (variant === 'classic') {
    for (const color of PRISM_COLORS) {
      deck.push(makeCard(counter, color, '0', 0));
      for (let num = 1; num <= 9; num += 1) {
        const sym = String(num) as CardSymbol;
        deck.push(makeCard(counter, color, sym, num));
        deck.push(makeCard(counter, color, sym, num));
      }
      for (let copy = 0; copy < 2; copy += 1) {
        deck.push(makeCard(counter, color, 'HOLD', 20));
        deck.push(makeCard(counter, color, 'FLIP', 20));
        deck.push(makeCard(counter, color, 'DRAW_2', 20, 2));
      }
    }
    for (let copy = 0; copy < 4; copy += 1) {
      deck.push(makeCard(counter, 'prism', 'PRISM', 50));
      deck.push(makeCard(counter, 'prism', 'PRISM_DRAW_4', 50, 4));
    }
  } else {
    // Extreme (Prism Surge) deck: 160 original cards with escalating penalties & purge
    for (const color of PRISM_COLORS) {
      for (let num = 0; num <= 9; num += 1) {
        const sym = String(num) as CardSymbol;
        deck.push(makeCard(counter, color, sym, num));
        deck.push(makeCard(counter, color, sym, num));
      }
      for (let copy = 0; copy < 3; copy += 1) {
        deck.push(makeCard(counter, color, 'HOLD', 20));
        deck.push(makeCard(counter, color, 'FLIP', 20));
        deck.push(makeCard(counter, color, 'DRAW_2', 20, 2));
        deck.push(makeCard(counter, color, 'PURGE_COLOR', 20));
      }
      for (let copy = 0; copy < 2; copy += 1) {
        deck.push(makeCard(counter, color, 'DRAW_4', 30, 4));
        deck.push(makeCard(counter, color, 'HOLD_ALL', 30));
      }
    }
    for (let copy = 0; copy < 6; copy += 1) {
      deck.push(makeCard(counter, 'prism', 'FLIP_DRAW_4', 50, 4));
      deck.push(makeCard(counter, 'prism', 'ROULETTE', 50));
    }
    for (let copy = 0; copy < 4; copy += 1) {
      deck.push(makeCard(counter, 'prism', 'DRAW_6', 50, 6));
      deck.push(makeCard(counter, 'prism', 'DRAW_10', 50, 10));
    }
  }

  return fisherYatesShuffle(deck, rng);
}

export function isCardPlayable(params: {
  card: PrismCard;
  topDiscard: PrismCard | null;
  activeColor: PrismColor;
  pendingDrawPenalty: number;
  variant: CardVariant;
}): boolean {
  const { card, topDiscard, activeColor, pendingDrawPenalty, variant } = params;
  if (pendingDrawPenalty > 0) {
    if (variant === 'classic') return false;
    // Extreme stacking: only draw cards with drawValue >= current top draw value
    const topDraw = topDiscard?.drawValue ?? 0;
    return card.drawValue > 0 && card.drawValue >= topDraw;
  }
  if (card.color === 'prism') return true;
  if (card.color === activeColor) return true;
  if (topDiscard && card.symbol === topDiscard.symbol) return true;
  return false;
}
