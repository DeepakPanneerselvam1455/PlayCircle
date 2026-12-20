import type { BaseGameState } from '@playcircle/core';

export type ChessClockPreset = 'untimed' | '1+0' | '3+2' | '5+0' | '10+5' | '15+10';
export type ChessColor = 'w' | 'b';

export interface ChessConfig {
  readonly clockPreset: ChessClockPreset;
}

export const CHESS_CLOCK_PRESETS: Readonly<
  Record<ChessClockPreset, { initialMs: number | null; incrementMs: number }>
> = {
  untimed: { initialMs: null, incrementMs: 0 },
  '1+0': { initialMs: 60_000, incrementMs: 0 },
  '3+2': { initialMs: 180_000, incrementMs: 2_000 },
  '5+0': { initialMs: 300_000, incrementMs: 0 },
  '10+5': { initialMs: 600_000, incrementMs: 5_000 },
  '15+10': { initialMs: 900_000, incrementMs: 10_000 },
};

export interface ChessMoveHistoryEntry {
  readonly ply: number;
  readonly color: ChessColor;
  readonly san: string;
  readonly from: string;
  readonly to: string;
  readonly promotion?: 'q' | 'r' | 'b' | 'n';
  readonly fenAfter: string;
}

export interface ChessState extends BaseGameState {
  readonly gameId: 'chess';
  readonly config: ChessConfig;
  readonly whiteSeatId: string;
  readonly blackSeatId: string;
  readonly fen: string;
  readonly pgn: string;
  readonly moveHistory: readonly ChessMoveHistoryEntry[];
  /** Counts normalized FEN positions (piece placement + turn + castling + ep) for threefold/fivefold */
  readonly positionCounts: Readonly<Record<string, number>>;
  readonly halfMoveClock: number;
  readonly remainingMs: { readonly w: number | null; readonly b: number | null };
  readonly lastMoveAtMs: number;
  readonly drawOfferedBySeatId: string | null;
  readonly endReason: string | null;
}

export type ChessAction =
  | { readonly type: 'MOVE'; readonly from: string; readonly to: string; readonly promotion?: 'q' | 'r' | 'b' | 'n' }
  | { readonly type: 'RESIGN' }
  | { readonly type: 'OFFER_DRAW' }
  | { readonly type: 'RESPOND_DRAW'; readonly accept: boolean }
  | { readonly type: 'CLAIM_DRAW'; readonly reason: 'threefold' | 'fifty-move' }
  | { readonly type: 'FLAG_TIMEOUT' };

export interface ChessLegalMove {
  readonly from: string;
  readonly to: string;
  readonly san: string;
  readonly promotion?: string;
}

export interface ChessPlayerView {
  readonly matchId: string;
  readonly gameId: 'chess';
  readonly version: number;
  readonly phase: ChessState['phase'];
  readonly players: ChessState['players'];
  readonly activeSeatId: string | null;
  readonly whiteSeatId: string;
  readonly blackSeatId: string;
  readonly myColor: ChessColor | null;
  readonly turnColor: ChessColor;
  readonly fen: string;
  readonly pgn: string;
  readonly inCheck: boolean;
  readonly moveHistory: readonly ChessMoveHistoryEntry[];
  readonly remainingMs: { readonly w: number | null; readonly b: number | null };
  readonly drawOfferedBySeatId: string | null;
  readonly canClaimThreefold: boolean;
  readonly canClaimFiftyMove: boolean;
  readonly legalMoves: readonly ChessLegalMove[];
  readonly endReason: string | null;
  readonly result: ChessState['result'];
}
