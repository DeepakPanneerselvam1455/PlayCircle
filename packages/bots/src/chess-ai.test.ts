import { describe, expect, it } from 'vitest';
import { createSeededRandomSource } from '@playcircle/core';
import { Chess } from 'chess.js';
import type { ChessPlayerView } from '@playcircle/game-chess';
import { chooseChessBotActionByLevel, type ChessBotLevel } from './chess-ai.js';

function makeViewFromFen(fen: string): ChessPlayerView {
  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true }).map((m) => ({
    from: m.from,
    to: m.to,
    san: m.san,
    ...(m.promotion ? { promotion: m.promotion } : {}),
  }));
  return {
    matchId: 'test-chess',
    gameId: 'chess',
    rulesVersion: 1,
    version: 0,
    phase: 'playing',
    players: [
      { seatId: 'w', guestId: 'g1', nickname: 'White', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
      { seatId: 'b', guestId: 'g2', nickname: 'Bot', avatar: 'triangle', isBot: true, connected: true, ready: true, isHost: false },
    ],
    activeSeatId: chess.turn() === 'w' ? 'w' : 'b',
    result: null,
    mySeatId: chess.turn() === 'w' ? 'w' : 'b',
    fen,
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    isCheckmate: chess.isCheckmate(),
    isDraw: chess.isDraw(),
    isStalemate: chess.isStalemate(),
    movesSan: [],
    capturedByWhite: [],
    capturedByBlack: [],
    clocksMs: { w: 300_000, b: 300_000 },
    clockPreset: '5+0',
    legalMoves,
    canClaimThreefold: false,
    canClaimFiftyMove: false,
    myColor: chess.turn(),
  } as ChessPlayerView;
}

describe('chooseChessBotActionByLevel (1–10)', () => {
  it('returns a valid legal move for every level 1 through 10', () => {
    const startFen = new Chess().fen();
    const view = makeViewFromFen(startFen);
    const rng = createSeededRandomSource(42);

    for (let lvl = 1; lvl <= 10; lvl += 1) {
      const action = chooseChessBotActionByLevel(view, lvl as ChessBotLevel, rng);
      expect(action).not.toBeNull();
      expect(action?.type).toBe('MOVE');
      if (action?.type === 'MOVE') {
        const match = view.legalMoves.some((m) => m.from === action.from && m.to === action.to);
        expect(match).toBe(true);
      }
    }
  });

  it('finds an immediate mate-in-1 at Level 10', () => {
    // Black to move: Qh4# is checkmate in 1 (Fool's Mate setup)
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2';
    const view = makeViewFromFen(fen);
    const rng = createSeededRandomSource(7);
    const action = chooseChessBotActionByLevel(view, 10, rng);
    expect(action).toEqual({ type: 'MOVE', from: 'd8', to: 'h4' });
  });

  it('captures a hanging queen at Level 8+', () => {
    // Black queen undefended on e5, white rook on e1 can take it cleanly
    const fen = '4k3/8/8/4q3/8/8/8/4R2K w - - 0 1';
    const view = makeViewFromFen(fen);
    const rng = createSeededRandomSource(9);
    const action = chooseChessBotActionByLevel(view, 8, rng);
    expect(action).toEqual({ type: 'MOVE', from: 'e1', to: 'e5' });
  });
});
