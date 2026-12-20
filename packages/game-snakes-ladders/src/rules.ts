export const BOARD_SIZE = 100;

/** Approved Master V3.0 §20 ladder routes (base -> top). */
export const LADDERS: Readonly<Record<number, number>> = {
  3: 22,
  8: 30,
  15: 44,
  21: 39,
  28: 65,
  37: 59,
  46: 68,
  55: 76,
  69: 90,
  82: 97,
};

/** Approved Master V3.0 §20 snake routes (head -> tail). */
export const SNAKES: Readonly<Record<number, number>> = {
  17: 6,
  34: 12,
  48: 26,
  53: 33,
  62: 19,
  71: 51,
  79: 42,
  88: 64,
  95: 73,
  99: 11,
};

export function resolveSquareJump(square: number): {
  finalSquare: number;
  trigger: 'none' | 'ladder' | 'snake';
} {
  const ladderTop = LADDERS[square];
  if (ladderTop !== undefined) {
    return { finalSquare: ladderTop, trigger: 'ladder' };
  }
  const snakeTail = SNAKES[square];
  if (snakeTail !== undefined) {
    return { finalSquare: snakeTail, trigger: 'snake' };
  }
  return { finalSquare: square, trigger: 'none' };
}

export function squareToBoardCoords(square: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(100, square));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const posInRow = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  const row = 9 - rowFromBottom;
  return { row, col };
}
