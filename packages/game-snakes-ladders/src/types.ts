import type { BaseGameState } from '@playcircle/core';

export interface SnakesConfig {
  readonly extraTurnOnSix: boolean;
  readonly exactFinish: boolean;
}

export const DEFAULT_SNAKES_CONFIG: SnakesConfig = {
  extraTurnOnSix: true,
  exactFinish: true,
};

export interface SnakesMoveRecord {
  readonly turnNumber: number;
  readonly seatId: string;
  readonly roll: number;
  readonly fromSquare: number;
  readonly landingSquare: number;
  readonly finalSquare: number;
  readonly trigger: 'none' | 'ladder' | 'snake' | 'overshoot' | 'win';
  readonly extraTurn: boolean;
}

export interface SnakesState extends BaseGameState {
  readonly gameId: 'snakes-and-ladders';
  readonly config: SnakesConfig;
  readonly positions: Readonly<Record<string, number>>;
  readonly turnNumber: number;
  readonly lastMove: SnakesMoveRecord | null;
  readonly finishOrder: readonly string[];
  readonly consecutiveSixes: number;
}

export interface SnakesRollAction {
  readonly type: 'ROLL_DICE';
  /** Resolved die value (1–6) injected strictly by the authoritative host/adapter. */
  readonly resolvedRoll: number;
}

export type SnakesAction = SnakesRollAction;

export interface SnakesPlayerView {
  readonly matchId: string;
  readonly gameId: 'snakes-and-ladders';
  readonly version: number;
  readonly phase: SnakesState['phase'];
  readonly players: SnakesState['players'];
  readonly activeSeatId: string | null;
  readonly config: SnakesConfig;
  readonly positions: Readonly<Record<string, number>>;
  readonly lastMove: SnakesMoveRecord | null;
  readonly finishOrder: readonly string[];
  readonly legalActions: readonly ('ROLL_DICE')[];
  readonly result: SnakesState['result'];
}

export type SnakesEvent =
  | { readonly type: 'DICE_ROLLED'; readonly move: SnakesMoveRecord }
  | { readonly type: 'GAME_FINISHED'; readonly winnerSeatId: string };
