import type { LudoColor, LudoPlayerState, LudoState } from './types.js';

export const OUTER_CIRCUIT_LENGTH = 52;
export const HOME_START_PROGRESS = 51;
export const FINISHED_PROGRESS = 56;

export const COLOR_ORDER: readonly LudoColor[] = ['violet', 'sky', 'emerald', 'amber'];
export const START_INDICES: readonly number[] = [0, 13, 26, 39];

/** 4 starts + 4 star safe squares on the 52-square outer circuit. */
export const SAFE_OUTER_SQUARES: ReadonlySet<number> = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export function toOuterSquare(startIndex: number, progress: number): number | null {
  if (progress < 0 || progress >= HOME_START_PROGRESS) return null;
  return (startIndex + progress) % OUTER_CIRCUIT_LENGTH;
}

export function isBlockadeAtOuter(
  state: LudoState,
  outerSquare: number,
  movingSeatId: string,
): boolean {
  if (!state.config.blockades) return false;
  for (const player of state.board) {
    if (player.seatId === movingSeatId) continue;
    const count = player.tokens.filter(
      (t) => toOuterSquare(player.startIndex, t.progress) === outerSquare,
    ).length;
    if (count >= 2) return true;
  }
  return false;
}

export function getLegalTokenIndicesForRoll(
  state: LudoState,
  player: LudoPlayerState,
  roll: number,
): number[] {
  const legal: number[] = [];

  for (const token of player.tokens) {
    if (token.progress === FINISHED_PROGRESS) continue;

    if (token.progress === -1) {
      if (roll === 6) {
        if (!isBlockadeAtOuter(state, player.startIndex, player.seatId)) {
          legal.push(token.tokenIndex);
        }
      }
      continue;
    }

    const nextProgress = token.progress + roll;
    if (nextProgress > FINISHED_PROGRESS) continue;

    if (state.config.captureRequired && nextProgress >= HOME_START_PROGRESS && !player.hasCaptured) {
      continue;
    }

    // Check intermediate outer squares for blockades
    let blocked = false;
    if (state.config.blockades) {
      for (let step = 1; step <= roll; step += 1) {
        const outer = toOuterSquare(player.startIndex, token.progress + step);
        if (outer !== null && isBlockadeAtOuter(state, outer, player.seatId)) {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      legal.push(token.tokenIndex);
    }
  }

  return legal;
}
