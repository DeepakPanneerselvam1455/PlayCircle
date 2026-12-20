import type { SnakesPlayerView, SnakesState } from './types.js';

export function buildSnakesPlayerView(
  state: SnakesState,
  seatId: string | null,
): SnakesPlayerView {
  const canRoll = state.phase === 'playing' && seatId !== null && state.activeSeatId === seatId;
  return {
    matchId: state.matchId,
    gameId: state.gameId,
    version: state.version,
    phase: state.phase,
    players: state.players,
    activeSeatId: state.activeSeatId,
    config: state.config,
    positions: state.positions,
    lastMove: state.lastMove,
    finishOrder: state.finishOrder,
    legalActions: canRoll ? ['ROLL_DICE'] : [],
    result: state.result,
  };
}
