import type { AvatarId } from './avatars.js';
import type { PlayCircleErrorCode } from './errors.js';
import type { GameModeId } from './modes.js';

export type GamePhase = 'lobby' | 'playing' | 'paused' | 'finished';

export interface PlayerSeat {
  readonly seatId: string;
  readonly guestId: string;
  readonly nickname: string;
  readonly avatar: AvatarId;
  readonly isBot: boolean;
  readonly botDifficulty?: 'easy' | 'medium' | 'hard';
  readonly connected: boolean;
  readonly ready: boolean;
  readonly isHost: boolean;
}

export interface PlacementEntry {
  readonly seatId: string;
  readonly guestId: string;
  readonly nickname: string;
  readonly place: number;
  readonly score?: number;
}

export interface GameResult {
  readonly matchId: string;
  readonly gameId: GameModeId;
  readonly reason: string;
  readonly finishedAt: number;
  readonly durationMs: number;
  readonly placements: readonly PlacementEntry[];
}

export interface EngineValidationResult {
  readonly ok: boolean;
  readonly code?: PlayCircleErrorCode;
  readonly message?: string;
}

export interface EngineApplyResult<TState, TEvent = unknown> {
  readonly ok: true;
  readonly state: TState;
  readonly events: readonly TEvent[];
}

export interface EngineApplyFailure {
  readonly ok: false;
  readonly code: PlayCircleErrorCode;
  readonly message: string;
}

export type EngineOutcome<TState, TEvent = unknown> =
  | EngineApplyResult<TState, TEvent>
  | EngineApplyFailure;

export interface BaseGameState {
  readonly matchId: string;
  readonly gameId: GameModeId;
  readonly rulesVersion: number;
  readonly version: number;
  readonly phase: GamePhase;
  readonly players: readonly PlayerSeat[];
  readonly activeSeatId: string | null;
  readonly startedAt: number;
  readonly updatedAt: number;
  readonly result: GameResult | null;
}

export interface GameEngine<TState extends BaseGameState, TAction, TConfig, TView, TEvent = unknown> {
  readonly gameId: GameModeId;
  readonly rulesVersion: number;
  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: TConfig;
    nowMs: number;
  }): TState;
  validateAction(state: TState, seatId: string, action: TAction): EngineValidationResult;
  getLegalActions(state: TState, seatId: string): readonly TAction[];
  applyAction(
    state: TState,
    seatId: string,
    action: TAction,
    nowMs: number,
  ): EngineOutcome<TState, TEvent>;
  getPlayerView(state: TState, seatId: string | null): TView;
  isGameOver(state: TState): boolean;
  calculateResult(state: TState): GameResult | null;
  serializeState(state: TState): string;
  restoreState(serialized: string): TState;
}
