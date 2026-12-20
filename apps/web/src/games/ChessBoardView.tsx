import { useMemo, useState } from 'react';
import { ArrowUpDown, Flag, Handshake } from 'lucide-react';
import { getAvatarDefinition } from '@playcircle/core';
import type { ChessPlayerView } from '@playcircle/game-chess';
import { chessPieceUrl, type ChessBoardTheme } from '../services/studio-assets.js';

interface ChessBoardViewProps {
  view: ChessPlayerView;
  canAct: boolean;
  onMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => void;
  onResign: () => void;
  onClaimDraw: (reason: 'threefold' | 'fifty-move') => void;
}

/** Crisp original PlayCircle-Studio Staunton SVG piece images (isolated gradients, zero Unicode). */
function StauntonPiece({ piece }: { piece: string }) {
  return (
    <img
      src={chessPieceUrl(piece)}
      alt=""
      aria-hidden="true"
      className="h-[88%] w-[88%] select-none pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.42)]"
    />
  );
}

const BOARD_PALETTES: Record<ChessBoardTheme, { light: string; dark: string; frame: string }> = {
  tournament: { light: '#EFEBD8', dark: '#6E8959', frame: '#332B23' },
  walnut: { light: '#F0D9B5', dark: '#946F51', frame: '#3D2514' },
  ocean: { light: '#DEE3E6', dark: '#547D99', frame: '#1B2D3E' },
  midnight: { light: '#CBD5E1', dark: '#334155', frame: '#0F172A' },
};

const PIECE_NAMES: Record<string, string> = {
  K: 'White King', Q: 'White Queen', R: 'White Rook', B: 'White Bishop', N: 'White Knight', P: 'White Pawn',
  k: 'Black King', q: 'Black Queen', r: 'Black Rook', b: 'Black Bishop', n: 'Black Knight', p: 'Black Pawn',
};

const START_COUNTS: Record<string, number> = {
  P: 8, N: 2, B: 2, R: 2, Q: 1,
  p: 8, n: 2, b: 2, r: 2, q: 1,
};

function parseFenBoard(fen: string): string[][] {
  const placement = fen.split(' ')[0] ?? '';
  return placement.split('/').map((rank) => {
    const row: string[] = [];
    for (const ch of rank) {
      const n = Number(ch);
      if (Number.isInteger(n) && n > 0) {
        for (let i = 0; i < n; i += 1) row.push('');
      } else {
        row.push(ch);
      }
    }
    return row;
  });
}

function formatClock(ms: number | null): string {
  if (ms === null) return 'Untimed';
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function ChessBoardView({
  view,
  canAct,
  onMove,
  onResign,
  onClaimDraw,
}: ChessBoardViewProps) {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [boardTheme, setBoardTheme] = useState<ChessBoardTheme>('tournament');
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [historyOpenMobile, setHistoryOpenMobile] = useState(false);
  const palette = BOARD_PALETTES[boardTheme];

  const board = useMemo(() => parseFenBoard(view.fen), [view.fen]);
  const lastMove = view.moveHistory[view.moveHistory.length - 1] ?? null;

  // Derive captured pieces accurately from board state
  const captured = useMemo(() => {
    const present: Record<string, number> = {};
    for (const row of board) {
      for (const p of row) {
        if (p) present[p] = (present[p] ?? 0) + 1;
      }
    }
    const lostWhite: string[] = [];
    const lostBlack: string[] = [];
    for (const [piece, total] of Object.entries(START_COUNTS)) {
      const missing = Math.max(0, total - (present[piece] ?? 0));
      for (let i = 0; i < missing; i += 1) {
        if (piece === piece.toUpperCase()) lostWhite.push(piece);
        else lostBlack.push(piece);
      }
    }
    return { lostWhite, lostBlack };
  }, [board]);

  const legalTargets = useMemo(
    () =>
      selectedSquare
        ? new Set(view.legalMoves.filter((m) => m.from === selectedSquare).map((m) => m.to))
        : new Set<string>(),
    [selectedSquare, view.legalMoves],
  );

  const whitePlayer = view.players.find((p) => p.seatId === view.whiteSeatId);
  const blackPlayer = view.players.find((p) => p.seatId === view.blackSeatId);

  const movePairs: Array<{ num: number; w: string; b: string }> = [];
  for (let i = 0; i < view.moveHistory.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      w: view.moveHistory[i]?.san ?? '',
      b: view.moveHistory[i + 1]?.san ?? '',
    });
  }

  const handleSquareClick = (sq: string) => {
    if (!canAct || view.phase !== 'playing') return;
    if (selectedSquare && legalTargets.has(sq)) {
      const isPromo = view.legalMoves.some(
        (m) => m.from === selectedSquare && m.to === sq && Boolean(m.promotion),
      );
      if (isPromo) {
        setPendingPromo({ from: selectedSquare, to: sq });
      } else {
        onMove(selectedSquare, sq);
      }
      setSelectedSquare(null);
      return;
    }
    const hasLegalFrom = view.legalMoves.some((m) => m.from === sq);
    setSelectedSquare(hasLegalFrom ? sq : null);
  };

  const renderStrip = (color: 'w' | 'b') => {
    const player = color === 'w' ? whitePlayer : blackPlayer;
    const isTurn = view.phase === 'playing' && view.turnColor === color;
    const clock = color === 'w' ? view.remainingMs.w : view.remainingMs.b;
    const capturedByThis = color === 'w' ? captured.lostBlack : captured.lostWhite;

    return (
      <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-2 backdrop-blur">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/30 bg-[#1B222C] text-base font-bold">
            {player ? getAvatarDefinition(player.avatar).symbol : '○'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-50">
              {player?.nickname ?? (color === 'w' ? 'White' : 'Black')}
            </p>
            <div className="flex items-center gap-0.5 text-[10px] text-slate-300 h-4">
              {capturedByThis.length === 0 ? (
                <span>—</span>
              ) : (
                capturedByThis.map((p, idx) => (
                  <span key={idx} className="inline-block h-4 w-4">
                    <StauntonPiece piece={p} />
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        <span
          className="rounded-lg px-3 py-1 text-base font-black tabular-nums"
          style={{
            backgroundColor: isTurn ? '#A3E635' : 'rgba(255,255,255,0.1)',
            color: isTurn ? '#0F172A' : '#E2E8F0',
          }}
        >
          {formatClock(clock)}
        </span>
      </div>
    );
  };

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6">
      {/* Board column */}
      <div className="flex flex-col items-center gap-2 w-full max-w-[min(92vw,74dvh,580px)]">
        {renderStrip(flipped ? 'w' : 'b')}

        <div
          className="grid w-full aspect-square grid-cols-8 overflow-hidden rounded-xl border-[6px] shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
          style={{ borderColor: palette.frame }}
          role="grid"
          aria-label="Chessboard"
        >
          {rows.map((rIdx) =>
            cols.map((fIdx) => {
              const piece = board[rIdx]?.[fIdx] ?? '';
              const file = FILES[fIdx] ?? 'a';
              const rank = 8 - rIdx;
              const sq = `${file}${rank}`;
              const isLight = (rIdx + fIdx) % 2 === 0;
              const isSelected = selectedSquare === sq;
              const isTarget = legalTargets.has(sq);
              const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isKingInCheck =
                view.inCheck &&
                piece !== '' &&
                piece.toLowerCase() === 'k' &&
                ((view.turnColor === 'w' && piece === 'K') ||
                  (view.turnColor === 'b' && piece === 'k'));

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={`${sq}${piece ? ` ${PIECE_NAMES[piece] ?? piece}` : ''}${isTarget ? ' legal target' : ''}`}
                  className="relative flex aspect-square items-center justify-center border-0 p-0 cursor-pointer"
                  style={{
                    backgroundColor: isKingInCheck
                      ? '#DC2626'
                      : isSelected
                        ? '#D97706'
                        : isLast
                          ? isLight
                            ? '#D9E086'
                            : '#9DA94F'
                          : isLight
                            ? palette.light
                            : palette.dark,
                  }}
                >
                  {piece ? <StauntonPiece piece={piece} /> : null}
                  {isTarget ? (
                    <span
                      className="pointer-events-none absolute inset-0 m-auto rounded-full"
                      style={
                        piece
                          ? { width: '88%', height: '88%', border: '4px solid rgba(15,23,42,0.45)' }
                          : { width: '30%', height: '30%', backgroundColor: 'rgba(15,23,42,0.35)' }
                      }
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        {renderStrip(flipped ? 'b' : 'w')}
      </div>

      {/* Right-hand Move History / Controls Panel (desktop always, mobile collapsible) */}
      <aside className="flex w-full max-w-[min(92vw,580px)] lg:w-72 shrink-0 flex-col rounded-2xl border border-white/15 bg-black/60 p-4 backdrop-blur gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-50">
            {view.phase === 'finished' ? `Result: ${view.endReason ?? 'Over'}` : 'Move History'}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label="Flip board orientation"
              className="pc-touch-target inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-bold text-slate-50 cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpenMobile((o) => !o)}
              className="pc-touch-target lg:hidden rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-bold text-slate-50 cursor-pointer"
            >
              {historyOpenMobile ? 'Hide' : 'Moves'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Board theme">
          {(['tournament', 'walnut', 'ocean', 'midnight'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={boardTheme === t}
              onClick={() => setBoardTheme(t)}
              className="rounded-lg border px-2 py-1 text-[10px] font-bold capitalize cursor-pointer"
              style={{
                borderColor: boardTheme === t ? '#FBBF24' : 'rgba(255,255,255,0.18)',
                backgroundColor: boardTheme === t ? 'rgba(251,191,36,0.18)' : 'rgba(255,255,255,0.06)',
                color: '#F8FAFC',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <div className={`${historyOpenMobile ? 'block' : 'hidden'} lg:block max-h-56 overflow-y-auto rounded-xl bg-black/35 p-2`}>
          {movePairs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">No moves yet.</p>
          ) : (
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="border-b border-white/10 text-left text-slate-400">
                  <th className="py-1 px-2">#</th>
                  <th className="py-1 px-2">White</th>
                  <th className="py-1 px-2">Black</th>
                </tr>
              </thead>
              <tbody>
                {movePairs.map((pair) => (
                  <tr key={pair.num} className="border-b border-white/5">
                    <td className="py-1 px-2 text-slate-400">{pair.num}.</td>
                    <td className="py-1 px-2 font-bold text-slate-100">{pair.w}</td>
                    <td className="py-1 px-2 font-bold text-lime-300">{pair.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {view.phase === 'playing' ? (
          <div className="grid grid-cols-2 gap-2">
            {view.canClaimThreefold ? (
              <button
                type="button"
                onClick={() => onClaimDraw('threefold')}
                className="pc-touch-target col-span-2 rounded-xl border border-amber-400/60 bg-amber-950/60 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer"
              >
                <Handshake className="inline h-4 w-4 mr-1" aria-hidden="true" />
                Claim 3-fold draw
              </button>
            ) : null}
            {view.canClaimFiftyMove ? (
              <button
                type="button"
                onClick={() => onClaimDraw('fifty-move')}
                className="pc-touch-target col-span-2 rounded-xl border border-amber-400/60 bg-amber-950/60 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer"
              >
                Claim 50-move draw
              </button>
            ) : null}
            <button
              type="button"
              onClick={onResign}
              className="pc-touch-target col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-900/70 px-3 py-2 text-xs font-extrabold text-white cursor-pointer hover:bg-rose-800/80"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              Resign
            </button>
          </div>
        ) : null}
      </aside>

      {/* Promotion chooser dialog */}
      {pendingPromo ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose promotion piece"
        >
          <div className="rounded-2xl border border-white/20 bg-[#111827] p-5 text-center space-y-3">
            <h3 className="text-base font-extrabold text-slate-50">Promote pawn</h3>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                <button
                  key={promo}
                  type="button"
                  onClick={() => {
                    onMove(pendingPromo.from, pendingPromo.to, promo);
                    setPendingPromo(null);
                  }}
                  className="pc-touch-target flex h-16 w-16 items-center justify-center rounded-xl border border-white/25 bg-white/10 cursor-pointer hover:bg-white/20"
                  aria-label={`Promote to ${promo}`}
                >
                  <StauntonPiece piece={view.turnColor === 'w' ? promo.toUpperCase() : promo} />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
