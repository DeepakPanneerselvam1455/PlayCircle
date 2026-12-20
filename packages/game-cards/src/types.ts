import type { BaseGameState } from '@playcircle/core';

export type PrismColor = 'crimson' | 'cobalt' | 'jade' | 'gold';
export type CardColor = PrismColor | 'prism';
export type CardVariant = 'classic' | 'extreme';
export type ChallengePolicy = 'casual' | 'strict';

export type CardSymbol =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'HOLD' | 'FLIP' | 'DRAW_2' | 'DRAW_4' | 'HOLD_ALL' | 'PURGE_COLOR'
  | 'PRISM' | 'PRISM_DRAW_4' | 'FLIP_DRAW_4' | 'DRAW_6' | 'DRAW_10' | 'ROULETTE';

export interface PrismCard {
  readonly id: string;
  readonly color: CardColor;
  readonly symbol: CardSymbol;
  readonly pointValue: number;
  readonly drawValue: number;
}

export interface PrismConfig {
  readonly variant: CardVariant;
  readonly challengePolicy: ChallengePolicy;
  readonly startingHandSize: number;
  readonly eliminationThreshold: number; // used in extreme (default 25)
  readonly handSwapEnabled: boolean;
}

export interface PendingChallenge {
  readonly playedBySeatId: string;
  readonly targetSeatId: string;
  readonly priorColor: PrismColor;
  /** Recorded privately at play time — never leaked before resolution. */
  readonly offenderHadPriorColor: boolean;
  readonly penaltyCount: number;
}

export interface PrismState extends BaseGameState {
  readonly gameId: 'cards-classic' | 'cards-extreme';
  readonly config: PrismConfig;
  readonly drawPile: readonly PrismCard[];
  readonly discardPile: readonly PrismCard[];
  readonly hands: Readonly<Record<string, readonly PrismCard[]>>;
  readonly eliminatedSeatIds: readonly string[];
  readonly activeColor: PrismColor;
  readonly direction: 1 | -1;
  readonly pendingDrawPenalty: number;
  readonly lastCardCalledBy: Readonly<Record<string, boolean>>;
  readonly pendingChallenge: PendingChallenge | null;
  readonly lastActionSummary: string;
}

export type PrismAction =
  | {
      readonly type: 'PLAY_CARD';
      readonly cardId: string;
      readonly chosenColor?: PrismColor;
      readonly swapTargetSeatId?: string;
    }
  | { readonly type: 'DRAW_CARD' }
  | { readonly type: 'CALL_LAST' }
  | { readonly type: 'CATCH_LAST'; readonly targetSeatId: string }
  | { readonly type: 'RESOLVE_CHALLENGE'; readonly challenge: boolean };

/** Public view strictly filtered per seat: zero hidden opponent cards or draw order. */
export interface PrismPlayerView {
  readonly matchId: string;
  readonly gameId: 'cards-classic' | 'cards-extreme';
  readonly version: number;
  readonly phase: PrismState['phase'];
  readonly players: PrismState['players'];
  readonly activeSeatId: string | null;
  readonly config: PrismConfig;
  readonly activeColor: PrismColor;
  readonly direction: 1 | -1;
  readonly topDiscard: PrismCard | null;
  readonly drawPileCount: number;
  readonly discardPileCount: number;
  readonly pendingDrawPenalty: number;
  readonly myHand: readonly PrismCard[];
  readonly opponentCounts: Readonly<Record<string, number>>;
  readonly eliminatedSeatIds: readonly string[];
  readonly pendingChallengeTargetSeatId: string | null;
  readonly playableCardIds: readonly string[];
  readonly canDraw: boolean;
  readonly lastActionSummary: string;
  readonly result: PrismState['result'];
}
