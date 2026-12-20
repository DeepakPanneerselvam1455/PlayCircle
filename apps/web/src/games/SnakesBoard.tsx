import { Dices } from 'lucide-react';
import { getAvatarDefinition } from '@playcircle/core';
import { squareToBoardCoords, type SnakesPlayerView } from '@playcircle/game-snakes-ladders';
import { DieFace } from '../components/match/DieFace.js';
import { snakesBoardUrl, snakesTokenUrl } from '../services/studio-assets.js';

interface SnakesBoardProps {
  view: SnakesPlayerView;
  canAct: boolean;
  onRoll: () => void;
}

export function SnakesBoard({ view, canAct, onRoll }: SnakesBoardProps) {
  const activePlayer = view.players.find((p) => p.seatId === view.activeSeatId);
  const standings = [...view.players].sort(
    (a, b) => (view.positions[b.seatId] ?? 0) - (view.positions[a.seatId] ?? 0),
  );

  // Never fabricate a fake 5 before the first roll!
  const dieValue = view.lastMove?.roll ?? null;
  const rollEventKey = dieValue !== null ? `${view.matchId}-v${view.version}` : null;

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6">
      {/* Studio 1000×1000 carved timber jungle board */}
      <div
        className="relative w-full max-w-[min(92vw,76dvh,600px)] aspect-square overflow-hidden rounded-2xl border-[6px] bg-[#4A2B16] shadow-[0_18px_42px_rgba(0,0,0,0.68)]"
        style={{ borderColor: '#4A2B16' }}
      >
        <img
          src={snakesBoardUrl()}
          alt="Snakes and Ladders 10 by 10 board"
          className="h-full w-full block object-contain"
        />

        {/* Overlay real Studio jewel tokens at exact (100*col+52, 100*row+58) anchor */}
        <div className="pointer-events-none absolute inset-0">
          {view.players.map((p, idx) => {
            const pos = view.positions[p.seatId] ?? 0;
            const sameTile = view.players.filter((o) => (view.positions[o.seatId] ?? 0) === pos);
            const slot = sameTile.findIndex((o) => o.seatId === p.seatId);
            const offX = sameTile.length > 1 ? ((slot % 2) - 0.5) * 3 : 0;
            const offY = sameTile.length > 1 ? (Math.floor(slot / 2) - 0.5) * 3 : 0;

            let leftPct = 4 + idx * 5.5;
            let topPct = 96;
            if (pos >= 1 && pos <= 100) {
              const { row, col } = squareToBoardCoords(pos);
              leftPct = ((100 * col + 52) / 1000) * 100 + offX;
              topPct = ((100 * row + 58) / 1000) * 100 + offY;
            }

            return (
              <div
                key={p.seatId}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-[7%] w-[7%] transition-all duration-300"
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                title={`${p.nickname} on square ${pos}`}
              >
                <img
                  src={snakesTokenUrl(idx)}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)]"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Right margin standings + 3D Studio ivory die + golden Roll button */}
      <aside className="flex w-full max-w-[min(92vw,600px)] lg:w-64 shrink-0 flex-col gap-3">
        <div className="rounded-2xl border border-amber-500/35 bg-[#1B1209]/80 p-3.5 backdrop-blur space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
            Standings
          </h2>
          <ol className="space-y-1.5 list-none p-0 m-0">
            {standings.map((p, idx) => {
              const pIdx = view.players.findIndex((x) => x.seatId === p.seatId);
              const av = getAvatarDefinition(p.avatar);
              const isTurn = view.activeSeatId === p.seatId && view.phase === 'playing';
              return (
                <li
                  key={p.seatId}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm"
                  style={{
                    borderColor: isTurn ? '#FBBF24' : 'rgba(255,255,255,0.12)',
                    backgroundColor: isTurn ? 'rgba(251,191,36,0.14)' : 'rgba(0,0,0,0.35)',
                  }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-amber-300 w-5">{idx + 1}.</span>
                    <img
                      src={snakesTokenUrl(pIdx >= 0 ? pIdx : idx)}
                      alt=""
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0"
                    />
                    <span className="truncate font-bold text-slate-50" title={av.label}>
                      {p.nickname}
                    </span>
                  </span>
                  <span className="font-black tabular-nums text-amber-100">
                    {view.positions[p.seatId] ?? 0}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex items-center justify-between lg:flex-col gap-3 rounded-2xl border border-amber-500/35 bg-[#1B1209]/85 p-4 backdrop-blur text-center">
          <div className="flex items-center gap-3 lg:flex-col">
            <DieFace value={dieValue} rollEventKey={rollEventKey} size={66} />
            <div className="text-left lg:text-center">
              <p className="text-sm font-extrabold text-amber-200">
                {view.phase === 'finished'
                  ? `Winner: ${view.result?.placements[0]?.nickname ?? 'Player'}`
                  : `${activePlayer?.nickname ?? 'Player'} to roll`}
              </p>
              <p className="text-[11px] text-amber-100/80">
                {view.lastMove
                  ? `Rolled ${view.lastMove.roll}: ${view.lastMove.fromSquare} → ${view.lastMove.landingSquare}${
                      view.lastMove.landingSquare !== view.lastMove.finalSquare
                        ? ` → ${view.lastMove.finalSquare} (${view.lastMove.trigger})`
                        : view.lastMove.trigger === 'overshoot'
                          ? ' (stay)'
                          : ''
                    }`
                  : 'Exact finish at 100'}
              </p>
            </div>
          </div>

          {view.phase === 'playing' ? (
            <button
              type="button"
              disabled={!canAct}
              onClick={onRoll}
              className="pc-touch-target inline-flex w-auto lg:w-full items-center justify-center gap-2 rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 px-6 py-2.5 text-sm font-black text-slate-950 shadow-lg cursor-pointer disabled:opacity-50"
            >
              <Dices className="h-5 w-5" aria-hidden="true" />
              Roll dice
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
