import { useLayoutEffect, useRef } from 'react';
import { Check, Flag, RefreshCw, SkipForward, Sparkles } from 'lucide-react';
import type { TodPlayerView, TodPromptType } from '@playcircle/game-truth-or-dare';
import {
  partyBadgeUrl,
  partyBottleUrl,
  partyCardUrl,
  partySeatUrl,
  partyTableUrl,
} from '../services/studio-assets.js';

interface TruthOrDareViewProps {
  view: TodPlayerView;
  canAct: boolean;
  onChooseType: (promptType: TodPromptType) => void;
  onComplete: () => void;
  onSkip: () => void;
  onReplace: () => void;
  onReport: (promptId: string) => void;
  onRestartPool: () => void;
}

export function TruthOrDareView({
  view,
  canAct,
  onChooseType,
  onComplete,
  onSkip,
  onReplace,
  onReport,
  onRestartPool,
}: TruthOrDareViewProps) {
  const activeIdx = Math.max(
    0,
    view.players.findIndex((p) => p.seatId === view.activeSeatId),
  );
  const active = view.players[activeIdx];
  const total = Math.max(1, view.players.length);
  // bottle.svg points straight up (0° = top / seat index 0 at -90° polar angle)
  const targetAngleDeg = (activeIdx / total) * 360;
  const bottle = useRef<HTMLDivElement>(null);
  const previousAngle = useRef(0);
  useLayoutEffect(() => {
    const from = previousAngle.current;
    previousAngle.current = targetAngleDeg;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const travel = 1080 + (targetAngleDeg - from + 360) % 360;
    const animation = bottle.current?.animate?.(
      [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${from + travel}deg)` }],
      { duration: 1550, easing: 'cubic-bezier(.12,.55,.18,1)' },
    );
    return () => animation?.cancel();
  }, [targetAngleDeg, view.round]);

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row items-center justify-center gap-6 lg:gap-10 py-2">
      {/* Studio polished round table with radial numbered seats & emerald glass bottle */}
      {view.turnPhase !== 'responding' ? (
        <div
          className="relative flex aspect-square w-full max-w-[min(86vw,56dvh,420px)] items-center justify-center"
          role="region"
          aria-label="Player selection table"
        >
          <img
            src={partyTableUrl()}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.7)]"
          />

          {/* Radial seat medallions */}
          {view.players.map((p, idx) => {
            const angleRad = ((idx / total) * 360 - 90) * (Math.PI / 180);
            const rPercent = 36;
            const left = 50 + rPercent * Math.cos(angleRad);
            const top = 50 + rPercent * Math.sin(angleRad);
            const isSelected = p.seatId === view.activeSeatId;

            return (
              <div
                key={p.seatId}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                <div
                  className="h-12 w-12 sm:h-14 sm:w-14 rounded-full p-0.5 transition-shadow"
                  style={{
                    boxShadow: isSelected ? '0 0 24px rgba(251,191,36,0.9)' : undefined,
                  }}
                >
                  <img
                    src={partySeatUrl(idx + 1)}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span
                  className="max-w-[96px] truncate rounded-full px-2 py-0.5 text-[11px] font-extrabold border"
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.82)',
                    borderColor: isSelected ? '#FBBF24' : 'rgba(255,255,255,0.2)',
                    color: isSelected ? '#FDE68A' : '#F8FAFC',
                  }}
                >
                  {p.nickname}
                </span>
              </div>
            );
          })}

          {/* Studio emerald glass bottle eased to active seat */}
          <div
            ref={bottle}
            className="pointer-events-none h-24 w-24 sm:h-28 sm:w-28"
            style={{ transform: `rotate(${targetAngleDeg}deg)` }}
            aria-hidden="true"
          >
            <img
              src={partyBottleUrl()}
              alt=""
              className="h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.7)]"
            />
          </div>
        </div>
      ) : null}

      {/* Right panel: Active title + Studio group/difficulty badges + illustrated Truth/Dare cards */}
      <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-amber-200">
            {active ? `${active.nickname}, your turn` : 'Session complete'}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <img
              src={partyBadgeUrl(view.group)}
              alt={`Group: ${view.group}`}
              className="h-6 object-contain"
            />
            <img
              src={partyBadgeUrl(view.effectiveDifficulty)}
              alt={`Ceiling: ${view.effectiveDifficulty}`}
              className="h-6 object-contain"
            />
            <span className="text-xs font-semibold text-slate-300">
              Round {view.round}/{view.totalRounds} · {view.remainingPromptCount} left
            </span>
          </div>
        </div>

        {view.turnPhase === 'choosing' ? (
          <>
            <div className="grid w-full grid-cols-2 gap-4">
              <button
                type="button"
                disabled={!canAct}
                onClick={() => onChooseType('truth')}
                aria-label="Choose Truth"
                className="overflow-hidden rounded-2xl border-2 border-cyan-300/75 bg-transparent p-0 shadow-[0_0_28px_rgba(34,211,238,0.35)] cursor-pointer transition-transform hover:-translate-y-1.5 disabled:opacity-50"
              >
                <img src={partyCardUrl('truth')} alt="Truth" className="h-auto w-full block" />
              </button>

              <button
                type="button"
                disabled={!canAct}
                onClick={() => onChooseType('dare')}
                aria-label="Choose Dare"
                className="overflow-hidden rounded-2xl border-2 border-fuchsia-300/75 bg-transparent p-0 shadow-[0_0_28px_rgba(217,70,239,0.35)] cursor-pointer transition-transform hover:-translate-y-1.5 disabled:opacity-50"
              >
                <img src={partyCardUrl('dare')} alt="Dare" className="h-auto w-full block" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Prompts are generated dynamically for your selected group and comfort level. Voluntary skips never carry a penalty.
            </p>
          </>
        ) : null}

        {view.turnPhase === 'responding' && view.currentPrompt ? (
          <div
            className="w-full rounded-2xl border-2 p-6 text-left shadow-2xl space-y-4"
            style={{
              borderColor: view.currentPrompt.type === 'truth' ? '#22D3EE' : '#D946EF',
              backgroundColor: 'rgba(15, 23, 42, 0.88)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-xs font-black uppercase tracking-widest"
                  style={{ color: view.currentPrompt.type === 'truth' ? '#67E8F9' : '#F0ABFC' }}
                >
                  {view.currentPrompt.type} · {view.currentPrompt.difficulty}
                </span>
                {view.currentPrompt.source === 'ai-live' || view.currentPrompt.source === 'ai-local' ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {view.currentPrompt.source === 'ai-live' ? 'AI Generated' : 'Smart AI'}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onReport(view.currentPrompt?.id ?? '')}
                className="pc-touch-target inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                Hide prompt
              </button>
            </div>

            <p className="text-lg sm:text-xl font-semibold leading-snug text-white">
              {view.currentPrompt.prompt}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" disabled={!canAct} onClick={onComplete} className="pc-btn-primary text-sm">
                <Check className="h-4 w-4" aria-hidden="true" />
                Complete
              </button>
              <button type="button" disabled={!canAct} onClick={onSkip} className="pc-btn-secondary text-sm">
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                Skip
              </button>
              <button type="button" disabled={!canAct} onClick={onReplace} className="pc-btn-secondary text-sm">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Replace
              </button>
            </div>
          </div>
        ) : null}

        {view.turnPhase === 'exhausted' ? (
          <div className="w-full rounded-2xl border border-white/20 bg-black/65 p-6 space-y-3">
            <p className="font-bold text-slate-100">
              No unused prompts match the current comfort filters.
            </p>
            <button type="button" className="pc-btn-primary" onClick={onRestartPool}>
              Restart prompt pool
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
