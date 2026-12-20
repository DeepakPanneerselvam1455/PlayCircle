import type { CardColor, CardSymbol, CardVariant } from '@playcircle/game-cards';
import type { LudoColor } from '@playcircle/game-ludo';
import type { TodDifficulty, TodGroup } from '@playcircle/game-truth-or-dare';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
const ROOT = `${BASE}/assets/playcircle-v2`;

export const STUDIO_ASSET_VERSION = 'playcircle-v2';

export function cardBackUrl(variant: CardVariant): string {
  return `${ROOT}/cards/${variant}/back.svg`;
}

export function cardTableUrl(variant: CardVariant): string {
  return `${ROOT}/cards/${variant}/table.svg`;
}

export function cardFaceUrl(variant: CardVariant, color: CardColor, symbol: CardSymbol): string {
  return `${ROOT}/cards/${variant}/faces/${color}-${symbol}.svg`;
}

export function cardActionIconUrl(symbol: CardSymbol, surface: 'dark' | 'light' = 'dark'): string {
  return `${ROOT}/cards/actions/${surface}/${symbol}.svg`;
}

export function dieFaceUrl(face: number): string {
  const clamped = Math.max(1, Math.min(6, Math.round(face)));
  return `${ROOT}/dice/${clamped}.svg`;
}

export type LudoSkin = 'playcircle' | 'heritage';

export function ludoBoardUrl(skin: LudoSkin = 'playcircle'): string {
  return skin === 'heritage' ? `${ROOT}/ludo/heritage.svg` : `${ROOT}/ludo/board.svg`;
}

const HERITAGE_COLOR_MAP: Record<LudoColor, string> = {
  violet: 'red',
  sky: 'green',
  emerald: 'yellow',
  amber: 'blue',
};

export function ludoPawnUrl(color: LudoColor, tokenIndex?: number, skin: LudoSkin = 'playcircle'): string {
  const key = skin === 'heritage' ? HERITAGE_COLOR_MAP[color] : color;
  if (tokenIndex !== undefined && tokenIndex >= 0 && tokenIndex <= 3) {
    return `${ROOT}/ludo/numbered/${key}-${tokenIndex + 1}.svg`;
  }
  return `${ROOT}/ludo/pawns/${key}.svg`;
}

export type ChessBoardTheme = 'tournament' | 'walnut' | 'ocean' | 'midnight';

export function chessBoardUrl(theme: ChessBoardTheme = 'tournament'): string {
  return `${ROOT}/chess/boards/${theme}.svg`;
}

const CHESS_PIECE_NAME: Record<string, string> = {
  K: 'white-king',
  Q: 'white-queen',
  R: 'white-rook',
  B: 'white-bishop',
  N: 'white-knight',
  P: 'white-pawn',
  k: 'black-king',
  q: 'black-queen',
  r: 'black-rook',
  b: 'black-bishop',
  n: 'black-knight',
  p: 'black-pawn',
};

export function chessPieceUrl(fenChar: string): string {
  const name = CHESS_PIECE_NAME[fenChar] ?? 'white-pawn';
  return `${ROOT}/chess/pieces/${name}.svg`;
}

export function chessMarkerUrl(marker: 'capture' | 'check' | 'last-move' | 'legal' | 'selected'): string {
  return `${ROOT}/chess/markers/${marker}.svg`;
}

export function snakesBoardUrl(): string {
  return `${ROOT}/snakes/board.svg`;
}

const SNAKES_TOKEN_ORDER = ['prism', 'cobalt', 'jade', 'gold', 'crimson', 'pearl'] as const;

export function snakesTokenUrl(seatIndex: number): string {
  const key = SNAKES_TOKEN_ORDER[seatIndex % SNAKES_TOKEN_ORDER.length] ?? 'prism';
  return `${ROOT}/snakes/tokens/${key}.svg`;
}

export function partyTableUrl(): string {
  return `${ROOT}/party/table.svg`;
}

export function partyBottleUrl(): string {
  return `${ROOT}/party/bottle.svg`;
}

export function partyCardUrl(type: 'truth' | 'dare'): string {
  return `${ROOT}/party/${type}.svg`;
}

export function partyBadgeUrl(badge: TodGroup | TodDifficulty): string {
  return `${ROOT}/party/badges/${badge}.svg`;
}

export function partySeatUrl(seatNumber: number): string {
  const n = Math.max(1, Math.min(8, Math.round(seatNumber)));
  return `${ROOT}/party/seats/${n}.svg`;
}

export function partyWheelUrl(playerCount: number): string {
  const n = Math.max(2, Math.min(8, Math.round(playerCount)));
  return `${ROOT}/party/wheels/${n}.svg`;
}
