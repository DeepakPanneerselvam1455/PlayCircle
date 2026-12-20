import type { BaseGameState } from '@playcircle/core';

export type LudoColor = 'violet' | 'sky' | 'emerald' | 'amber';
export type LudoPreset = 'standard' | 'quick' | 'fast';

export interface LudoConfig {
  readonly preset: LudoPreset;
  readonly blockades: boolean;
  readonly captureRequired: boolean;
  readonly tokensToWin: number;
}

export const DEFAULT_LUDO_CONFIG: LudoConfig = {
  preset: 'standard',
  blockades: false,
  captureRequired: false,
  tokensToWin: 4,
};

export interface LudoToken {
  readonly tokenIndex: number; // 0..3
  /** -1 = yard, 0..50 = outer circuit relative to color start, 51..55 = home stretch, 56 = finished */
  readonly progress: number;
}

export interface LudoPlayerState {
  readonly seatId: string;
  readonly color: LudoColor;
  readonly startIndex: number; // 0, 13, 26, 39
  readonly tokens: readonly LudoToken[];
  readonly hasCaptured: boolean;
}

export interface LudoMoveRecord {
  readonly seatId: string;
  readonly roll: number;
  readonly tokenIndex: number | null;
  readonly fromProgress: number | null;
  readonly toProgress: number | null;
  readonly capturedCount: number;
  readonly cancelledThirdSix: boolean;
  readonly bonusRoll: boolean;
}

export interface LudoState extends BaseGameState {
  readonly gameId: 'ludo';
  readonly config: LudoConfig;
  readonly board: readonly LudoPlayerState[];
  readonly pendingRoll: number | null;
  readonly consecutiveSixes: number;
  readonly lastMove: LudoMoveRecord | null;
  readonly finishOrder: readonly string[];
}

export type LudoAction =
  | { readonly type: 'ROLL_DICE'; readonly resolvedRoll: number }
  | { readonly type: 'MOVE_TOKEN'; readonly tokenIndex: number };

export interface LudoPlayerView {
  readonly matchId: string;
  readonly gameId: 'ludo';
  readonly version: number;
  readonly phase: LudoState['phase'];
  readonly players: LudoState['players'];
  readonly activeSeatId: string | null;
  readonly config: LudoConfig;
  readonly board: readonly LudoPlayerState[];
  readonly pendingRoll: number | null;
  readonly consecutiveSixes: number;
  readonly legalTokenIndices: readonly number[];
  readonly canRoll: boolean;
  readonly lastMove: LudoMoveRecord | null;
  readonly finishOrder: readonly string[];
  readonly result: LudoState['result'];
}
