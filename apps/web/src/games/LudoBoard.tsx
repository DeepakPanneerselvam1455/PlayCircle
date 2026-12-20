import { useState } from 'react';
import { Dices } from 'lucide-react';
import { getAvatarDefinition } from '@playcircle/core';
import {
  FINISHED_PROGRESS,
  toOuterSquare,
  type LudoColor,
  type LudoPlayerState,
  type LudoPlayerView,
} from '@playcircle/game-ludo';
import { DieFace } from '../components/match/DieFace.js';
import { ludoBoardUrl, ludoPawnUrl, type LudoSkin } from '../services/studio-assets.js';

interface LudoBoardProps {
  view: LudoPlayerView;
  canAct: boolean;
  onRoll: () => void;
  onMoveToken: (tokenIndex: number) => void;
}

const PLAYCIRCLE_COLOR_STYLE: Record<LudoColor, { main: string; dark: string; light: string; symbol: string }> = {
  violet: { main: '#7C3AED', dark: '#4C1D95', light: '#C4B5FD', symbol: '○' },
  sky: { main: '#0284C7', dark: '#0C4A6E', light: '#7DD3FC', symbol: '△' },
  emerald: { main: '#059669', dark: '#064E3B', light: '#6EE7B7', symbol: '◇' },
  amber: { main: '#D97706', dark: '#78350F', light: '#FCD34D', symbol: '☆' },
};

const HERITAGE_COLOR_STYLE: Record<LudoColor, { main: string; dark: string; light: string; symbol: string }> = {
  violet: { main: '#DC2626', dark: '#7F1D1D', light: '#FCA5A5', symbol: '○' },
  sky: { main: '#16A34A', dark: '#14532D', light: '#86EFAC', symbol: '△' },
  emerald: { main: '#EAB308', dark: '#713F12', light: '#FDE047', symbol: '◇' },
  amber: { main: '#2563EB', dark: '#1E3A8A', light: '#93C5FD', symbol: '☆' },
};

/** Exact 52-square outer circuit mapped onto a 15×15 grid [col, row] (0..14). */
const OUTER_COORDS: readonly [number, number][] = [
  // Red/violet start at (1,6) -> right along row 6
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  // Up column 6
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  // Across top row 0
  [7, 0], [8, 0],
  // Green/sky start at (8,1) -> down column 8
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  // Right along row 6
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  // Down right col 14
  [14, 7], [14, 8],
  // Yellow/emerald start at (13,8) -> left along row 8
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  // Down column 8
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  // Left along bottom row 14
  [7, 14], [6, 14],
  // Blue/amber start at (6,13) -> up column 6
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  // Left along row 8
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  // Up left col 0
  [0, 7], [0, 6],
];

const HOME_PATHS: Record<LudoColor, readonly [number, number][]> = {
  violet: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6.4, 7]],
  sky: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6.4]],
  emerald: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [7.6, 7]],
  amber: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 7.6]],
};

const YARD_WELLS: Record<LudoColor, readonly [number, number][]> = {
  violet: [[1.6, 1.6], [3.4, 1.6], [1.6, 3.4], [3.4, 3.4]],
  sky: [[10.6, 1.6], [12.4, 1.6], [10.6, 3.4], [12.4, 3.4]],
  emerald: [[10.6, 10.6], [12.4, 10.6], [10.6, 12.4], [12.4, 12.4]],
  amber: [[1.6, 10.6], [3.4, 10.6], [1.6, 12.4], [3.4, 12.4]],
};

function getTokenGridCoord(player: LudoPlayerState, tokenIndex: number, progress: number): [number, number] {
  if (progress === -1) {
    return YARD_WELLS[player.color][tokenIndex] ?? [2, 2];
  }
  if (progress >= 51) {
    const idx = Math.min(5, progress - 51);
    return HOME_PATHS[player.color][idx] ?? [7, 7];
  }
  const outer = toOuterSquare(player.startIndex, progress) ?? 0;
  return OUTER_COORDS[outer] ?? [0, 0];
}

export function LudoBoard({ view, canAct, onRoll, onMoveToken }: LudoBoardProps) {
  const [skin, setSkin] = useState<LudoSkin>('playcircle');
  const active = view.players.find((p) => p.seatId === view.activeSeatId);

  // Use confirmed roll value only — NEVER fabricate a fake 5 before first roll!
  const displayedDieValue = view.pendingRoll ?? view.lastMove?.roll ?? null;
  const rollEventKey = displayedDieValue !== null ? `${view.matchId}-v${view.version}` : null;

  // Group tokens by integer grid cell so co-located pawns offset cleanly
  const tokenCoords: Array<{
    seatId: string;
    color: LudoColor;
    tokenIndex: number;
    gx: number;
    gy: number;
    isLegal: boolean;
  }> = [];

  for (const ps of view.board) {
    const isTurn = view.activeSeatId === ps.seatId;
    for (const tok of ps.tokens) {
      const [gx, gy] = getTokenGridCoord(ps, tok.tokenIndex, tok.progress);
      tokenCoords.push({
        seatId: ps.seatId,
        color: ps.color,
        tokenIndex: tok.tokenIndex,
        gx,
        gy,
        isLegal: isTurn && view.legalTokenIndices.includes(tok.tokenIndex) && canAct,
      });
    }
  }

  const colorStyle = skin === 'playcircle' ? PLAYCIRCLE_COLOR_STYLE : HERITAGE_COLOR_STYLE;

  const renderSeatCard = (ps: LudoPlayerState) => {
    const seat = view.players.find((p) => p.seatId === ps.seatId);
    const st = colorStyle[ps.color];
    const isTurn = view.activeSeatId === ps.seatId;
    const finishedCount = ps.tokens.filter((t) => t.progress === FINISHED_PROGRESS).length;

    return (
      <div
        key={ps.seatId}
        className="flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 backdrop-blur"
        style={{
          borderColor: isTurn ? '#FBBF24' : 'rgba(255,255,255,0.16)',
          backgroundColor: 'rgba(11, 18, 36, 0.8)',
          boxShadow: isTurn ? '0 0 18px rgba(251,191,36,0.35)' : undefined,
        }}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-black text-white shadow"
          style={{ backgroundColor: st.main, borderColor: st.light }}
          aria-hidden="true"
        >
          {seat ? getAvatarDefinition(seat.avatar).symbol : st.symbol}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-slate-50">
            {seat?.nickname ?? ps.seatId}
          </p>
          <div className="mt-1 flex items-center gap-1" aria-label={`${finishedCount} of 4 tokens finished`}>
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                className="h-2.5 w-2.5 rounded-full border"
                style={{
                  backgroundColor: dot < finishedCount ? st.main : 'transparent',
                  borderColor: st.light,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6">
      {/* Left seats (desktop) */}
      <div className="hidden lg:flex w-52 shrink-0 flex-col gap-4">
        {view.board.slice(0, 2).map(renderSeatCard)}
      </div>

      {/* Central 15×15 Lacquered Wooden Tabletop */}
      <div className="flex flex-col items-center gap-2 w-full max-w-[min(92vw,76dvh,600px)]">
        {/* Mobile compact top seats */}
        <div className="grid w-full grid-cols-2 gap-2 lg:hidden">
          {view.board.slice(0, 2).map(renderSeatCard)}
        </div>

        <div
          className="relative w-full aspect-square overflow-hidden rounded-2xl border-[6px] shadow-[0_18px_42px_rgba(0,0,0,0.65)]"
          style={{ borderColor: '#5B2A14', backgroundColor: '#F5EEDB' }}
        >
          <img
            src={ludoBoardUrl(skin)}
            alt="Ludo 15 by 15 board"
            className="h-full w-full block object-contain"
          />

          {/* Overlay real numbered Studio pawns using exact 960-unit coordinate system: ((col+1)*60, (row+1)*60) */}
          <div className="absolute inset-0">
            {tokenCoords.map((tok, i) => {
              const siblings = tokenCoords.filter(
                (o) => Math.abs(o.gx - tok.gx) < 0.1 && Math.abs(o.gy - tok.gy) < 0.1,
              );
              const sibIdx = siblings.findIndex(
                (o) => o.seatId === tok.seatId && o.tokenIndex === tok.tokenIndex,
              );
              const offX = siblings.length > 1 ? ((sibIdx % 2) - 0.5) * 2.2 : 0;
              const offY = siblings.length > 1 ? (Math.floor(sibIdx / 2) - 0.5) * 2.2 : 0;
              const leftPct = (((tok.gx + 1) * 60) / 960) * 100 + offX;
              const topPct = (((tok.gy + 1) * 60) / 960) * 100 + offY;

              const pawnImg = (
                <img
                  src={ludoPawnUrl(tok.color, tok.tokenIndex, skin)}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                />
              );

              if (tok.isLegal) {
                return (
                  <button
                    key={`${tok.seatId}-${tok.tokenIndex}-${i}`}
                    type="button"
                    onClick={() => onMoveToken(tok.tokenIndex)}
                    aria-label={`Move pawn ${tok.tokenIndex + 1}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-[7.2%] w-[7.2%] rounded-full border-2 border-amber-300 bg-transparent p-0 cursor-pointer shadow-[0_0_12px_rgba(251,191,36,0.9)] transition-transform hover:scale-110"
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  >
                    {pawnImg}
                  </button>
                );
              }

              return (
                <div
                  key={`${tok.seatId}-${tok.tokenIndex}-${i}`}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-[6.8%] w-[6.8%]"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                >
                  {pawnImg}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile bottom seats */}
        {view.board.length > 2 ? (
          <div className="grid w-full grid-cols-2 gap-2 lg:hidden">
            {view.board.slice(2, 4).map(renderSeatCard)}
          </div>
        ) : null}
      </div>

      {/* Right seats + physical die + controls */}
      <div className="flex w-full max-w-[min(92vw,600px)] lg:w-56 shrink-0 flex-col gap-3">
        <div className="hidden lg:flex flex-col gap-4">
          {view.board.slice(2, 4).map(renderSeatCard)}
        </div>

        <div className="flex items-center justify-between lg:flex-col lg:items-center gap-3 rounded-2xl border border-white/15 bg-black/50 p-3.5 backdrop-blur">
          <div className="flex items-center gap-3 lg:flex-col">
            <DieFace value={displayedDieValue} rollEventKey={rollEventKey} size={62} />
            <div className="text-left lg:text-center">
              <p className="text-sm font-extrabold text-amber-200">
                {view.phase === 'finished'
                  ? `Winner: ${view.result?.placements[0]?.nickname ?? 'Player'}`
                  : `${active?.nickname ?? 'Player'}’s turn`}
              </p>
              <p className="text-[11px] text-slate-300">
                {view.lastMove?.cancelledThirdSix
                  ? '3rd six cancelled!'
                  : view.lastMove?.capturedCount
                    ? `Captured ${view.lastMove.capturedCount}! Bonus roll.`
                    : view.pendingRoll !== null
                      ? `Rolled ${view.pendingRoll} — pick a pawn`
                      : 'Tap Roll dice'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSkin((s) => (s === 'playcircle' ? 'heritage' : 'playcircle'))}
            className="pc-touch-target hidden lg:inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-slate-200 cursor-pointer hover:bg-white/15"
          >
            Skin: {skin === 'playcircle' ? 'PlayCircle' : 'Heritage'}
          </button>

          {view.phase === 'playing' && view.canRoll ? (
            <button
              type="button"
              disabled={!canAct}
              onClick={onRoll}
              className="pc-touch-target inline-flex items-center justify-center gap-2 rounded-full border-2 border-amber-300 bg-gradient-to-b from-blue-500 to-blue-700 px-5 py-2 text-sm font-black text-white shadow-lg cursor-pointer disabled:opacity-50"
            >
              <Dices className="h-4 w-4" aria-hidden="true" />
              Roll dice
            </button>
          ) : null}

          {view.phase === 'playing' && view.legalTokenIndices.length > 0 && canAct ? (
            <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Choose legal pawn">
              {view.legalTokenIndices.map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onMoveToken(idx)}
                  className="pc-touch-target rounded-xl border border-amber-300 bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-200 cursor-pointer hover:bg-amber-400/35"
                >
                  Pawn {idx + 1}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
