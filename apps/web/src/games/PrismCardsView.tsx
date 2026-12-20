import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { getAvatarDefinition } from '@playcircle/core';
import type { PrismCard, PrismColor, PrismPlayerView } from '@playcircle/game-cards';
import { cardBackUrl, cardFaceUrl } from '../services/studio-assets.js';

interface PrismCardsViewProps {
  view: PrismPlayerView;
  canAct: boolean;
  passDeviceMode: boolean;
  onPlayCard: (cardId: string, chosenColor?: PrismColor) => void;
  onDrawCard: () => void;
  onCallLast: () => void;
  onResolveChallenge: (challenge: boolean) => void;
}

const SUIT_META: Record<
  string,
  { symbol: string; classicInk: string; extremeBg: string; border: string; label: string }
> = {
  crimson: {
    symbol: '◆',
    classicInk: '#B91C1C',
    extremeBg: 'linear-gradient(145deg, #991B1B 0%, #450A0A 100%)',
    border: '#FB7185',
    label: 'Crimson',
  },
  cobalt: {
    symbol: '●',
    classicInk: '#1D4ED8',
    extremeBg: 'linear-gradient(145deg, #1E40AF 0%, #0F172A 100%)',
    border: '#38BDF8',
    label: 'Cobalt',
  },
  jade: {
    symbol: '▲',
    classicInk: '#047857',
    extremeBg: 'linear-gradient(145deg, #065F46 0%, #022C22 100%)',
    border: '#34D399',
    label: 'Jade',
  },
  gold: {
    symbol: '■',
    classicInk: '#B45309',
    extremeBg: 'linear-gradient(145deg, #B45309 0%, #451A03 100%)',
    border: '#FBBF24',
    label: 'Gold',
  },
  prism: {
    symbol: '✦',
    classicInk: '#6D28D9',
    extremeBg: 'linear-gradient(145deg, #581C87 0%, #1E1B4B 100%)',
    border: '#C084FC',
    label: 'Prism',
  },
};

function CardBackSvg({ extreme, count }: { extreme: boolean; count: number }) {
  const variant = extreme ? 'extreme' : 'classic';
  return (
    <div
      className="relative flex h-[98px] w-[70px] sm:h-[136px] sm:w-[96px] items-center justify-center overflow-hidden rounded-xl border-2 shadow-[0_8px_18px_rgba(0,0,0,0.55)] select-none"
      style={{
        borderColor: extreme ? '#CE8646' : '#E2C07D',
        backgroundColor: extreme ? '#09080E' : '#0B1020',
      }}
      aria-label={`Draw pile (${count} cards remaining)`}
    >
      <img
        src={cardBackUrl(variant)}
        alt=""
        aria-hidden="true"
        className="h-full w-full object-cover"
      />
      <span className="absolute bottom-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
        {count}
      </span>
    </div>
  );
}

function CardFace({
  card,
  extreme,
  size = 'hand',
  selected = false,
  disabled = false,
  onClick,
}: {
  card: PrismCard;
  extreme: boolean;
  size?: 'hand' | 'pile';
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const suit = SUIT_META[card.color] ?? SUIT_META.prism;
  const variant = extreme ? 'extreme' : 'classic';
  const faceUrl = cardFaceUrl(variant, card.color, card.symbol);
  const dims =
    size === 'pile'
      ? 'h-[104px] w-[74px] sm:h-[140px] sm:w-[100px]'
      : 'h-[98px] w-[70px] sm:h-[140px] sm:w-[100px]';

  const classes = [
    'relative shrink-0 overflow-hidden rounded-xl border-2 flex items-center justify-center transition-transform duration-150',
    dims,
    selected
      ? '-translate-y-3 shadow-[0_0_20px_rgba(251,191,36,0.7),0_12px_20px_rgba(0,0,0,0.55)]'
      : 'shadow-[0_6px_14px_rgba(0,0,0,0.45)]',
    disabled ? 'opacity-50 cursor-not-allowed' : onClick ? 'cursor-pointer hover:-translate-y-2' : '',
  ].join(' ');

  const style = {
    borderColor: selected ? (extreme ? '#FFB547' : '#FBBF24') : extreme ? '#CE8646' : '#D6C7A9',
    backgroundColor: extreme ? '#120C10' : '#FFFDF8',
  };

  const inner = (
    <img
      src={faceUrl}
      alt=""
      aria-hidden="true"
      className="h-full w-full object-cover"
    />
  );

  if (!onClick) {
    return (
      <div className={classes} style={style} aria-label={`${suit?.label ?? ''} ${card.symbol}`}>
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={classes}
      style={style}
      aria-label={`Play ${suit?.label ?? ''} ${card.symbol}`}
    >
      {inner}
    </button>
  );
}

export function PrismCardsView({
  view,
  canAct,
  passDeviceMode,
  onPlayCard,
  onDrawCard,
  onCallLast,
  onResolveChallenge,
}: PrismCardsViewProps) {
  const extreme = view.gameId === 'cards-extreme';
  const [revealed, setRevealed] = useState(!passDeviceMode);
  const [wildCardId, setWildCardId] = useState<string | null>(null);

  useEffect(() => {
    if (!passDeviceMode) return;
    setRevealed(false);
    const hide = () => setRevealed(false);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [passDeviceMode, view.activeSeatId]);

  const active = view.players.find((p) => p.seatId === view.activeSeatId);
  const activeSuit = SUIT_META[view.activeColor] ?? SUIT_META.crimson;
  const opponents = view.players.filter((p) => p.seatId !== view.activeSeatId);
  const hasDrawPenalty = view.pendingDrawPenalty > 0;

  return (
    <div className="flex flex-1 min-h-0 flex-col justify-between gap-2 sm:gap-3">
      {/* Elliptical physical table */}
      <div
        className="relative flex flex-1 min-h-[300px] flex-col items-center justify-between overflow-hidden rounded-[2rem] sm:rounded-[999px] border-[8px] sm:border-[12px] p-3 sm:p-6 shadow-[inset_0_0_60px_rgba(0,0,0,0.6),0_18px_40px_rgba(0,0,0,0.6)]"
        style={{
          borderColor: extreme ? '#CE8646' : '#6B4226',
          boxShadow: extreme
            ? 'inset 0 0 70px rgba(0,0,0,0.72), 0 0 0 2px #FFB54755, 0 18px 40px rgba(0,0,0,0.65)'
            : 'inset 0 0 70px rgba(0,0,0,0.62), 0 0 0 2px #D4AF3766, 0 18px 40px rgba(0,0,0,0.65)',
          background: extreme
            ? 'radial-gradient(ellipse at 50% 42%, #5B192B 0%, #421321 52%, #200910 100%)'
            : 'radial-gradient(ellipse at 50% 42%, #195E45 0%, #104231 55%, #072219 100%)',
        }}
      >
        {/* Subtle PlayCircle embossed orbit motif */}
        <svg
          viewBox="0 0 400 220"
          className="pointer-events-none absolute inset-0 m-auto h-[65%] w-[65%] opacity-20"
          aria-hidden="true"
        >
          <ellipse cx="200" cy="110" rx="165" ry="75" fill="none" stroke={extreme ? '#FFB547' : '#E2C07D'} strokeWidth="1.5" />
          <ellipse cx="200" cy="110" rx="115" ry="52" fill="none" stroke={extreme ? '#FFB547' : '#E2C07D'} strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="35" cy="110" r="3" fill={extreme ? '#FFB547' : '#E2C07D'} />
          <circle cx="365" cy="110" r="3" fill={extreme ? '#FFB547' : '#E2C07D'} />
        </svg>

        {/* Opponent seats along far rim */}
        <div className="relative z-10 flex w-full flex-wrap items-start justify-center gap-3 sm:gap-8">
          {opponents.map((opp) => {
            const count = view.opponentCounts[opp.seatId] ?? 0;
            const elim = view.eliminatedSeatIds.includes(opp.seatId);
            const approachingElim = extreme && !elim && count >= 18;
            const av = getAvatarDefinition(opp.avatar);
            const fanCount = Math.min(5, Math.max(1, count));
            return (
              <div key={opp.seatId} className="flex flex-col items-center gap-1">
                <div
                  className="flex items-center gap-2 rounded-full border px-3 py-1 backdrop-blur"
                  style={{
                    borderColor: approachingElim ? '#FFB547' : 'rgba(255,255,255,0.2)',
                    backgroundColor: 'rgba(0,0,0,0.58)',
                  }}
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold"
                    style={{ borderColor: av.accentHex }}
                    aria-hidden="true"
                  >
                    {av.symbol}
                  </span>
                  <span className="text-xs font-bold text-slate-50">{opp.nickname}</span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-black tabular-nums">
                    {elim ? 'OUT' : `${count}`}
                  </span>
                </div>
                {!elim ? (
                  <div className="flex -space-x-3 opacity-90" aria-hidden="true">
                    {Array.from({ length: fanCount }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-7 w-5 rounded border shadow"
                        style={{
                          borderColor: extreme ? '#CE8646' : '#E2C07D',
                          backgroundColor: extreme ? '#120C10' : '#0E1B3E',
                          transform: `rotate(${(idx - Math.floor(fanCount / 2)) * 8}deg)`,
                        }}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Center: Penalty banner (Extreme) + Draw / Discard + Active Colour / Direction */}
        <div className="relative z-10 flex flex-col items-center gap-3 my-2">
          {extreme && hasDrawPenalty ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-full border-2 px-5 py-1.5 text-lg sm:text-2xl font-black tracking-wide uppercase tabular-nums shadow-[0_0_26px_rgba(255,181,71,0.55)]"
              style={{
                backgroundColor: '#2A0A10',
                borderColor: '#FFB547',
                color: '#FFB547',
              }}
            >
              Draw {view.pendingDrawPenalty}
            </div>
          ) : null}

          <div className="flex items-center gap-4 sm:gap-7">
            <button
              type="button"
              disabled={!canAct || !view.canDraw}
              onClick={onDrawCard}
              className="cursor-pointer transition-transform hover:-translate-y-1 disabled:opacity-65 disabled:cursor-not-allowed bg-transparent border-0 p-0"
              aria-label={hasDrawPenalty ? `Take ${view.pendingDrawPenalty} penalty cards` : 'Draw 1 card'}
            >
              <CardBackSvg extreme={extreme} count={view.drawPileCount} />
            </button>

            <div className="flex flex-col items-center gap-1.5 text-center">
              <div
                className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold backdrop-blur"
                style={{
                  borderColor: activeSuit?.border,
                  backgroundColor: 'rgba(0,0,0,0.62)',
                  color: '#F8FAFC',
                }}
              >
                <span style={{ color: activeSuit?.border }} aria-hidden="true">
                  {activeSuit?.symbol}
                </span>
                <span>{activeSuit?.label}</span>
                {view.direction === 1 ? (
                  <ArrowRight className="h-3.5 w-3.5" aria-label="Clockwise" />
                ) : (
                  <ArrowLeft className="h-3.5 w-3.5" aria-label="Counter-clockwise" />
                )}
              </div>
              <p className="max-w-[140px] text-[11px] font-medium text-slate-200/90 leading-tight">
                {view.lastActionSummary}
              </p>
            </div>

            {view.topDiscard ? (
              <CardFace card={view.topDiscard} extreme={extreme} size="pile" />
            ) : null}
          </div>

          {view.phase === 'finished' ? (
            <div
              className="rounded-xl border border-amber-300/70 bg-black/75 px-4 py-2 text-center shadow-lg"
              role="status"
            >
              <p className="text-sm font-black text-amber-300">
                Winner: {view.result?.placements[0]?.nickname ?? 'Player'}
              </p>
            </div>
          ) : null}
        </div>

        {/* Turn status + Pass/Reveal or Challenge controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          <span
            className="rounded-full border px-3 py-1 text-xs font-extrabold"
            style={{
              borderColor: canAct ? '#FBBF24' : 'rgba(255,255,255,0.2)',
              backgroundColor: 'rgba(0,0,0,0.62)',
              color: canAct ? '#FDE68A' : '#E2E8F0',
            }}
          >
            {view.phase === 'finished'
              ? 'Match finished'
              : `${active?.nickname ?? 'Player'}’s turn`}
          </span>

          {hasDrawPenalty && canAct ? (
            <button
              type="button"
              onClick={onDrawCard}
              className="pc-touch-target rounded-xl border-2 px-4 py-1.5 text-sm font-black uppercase cursor-pointer shadow-lg"
              style={{
                backgroundColor: '#92400E',
                borderColor: '#FFB547',
                color: '#FFFBEB',
              }}
            >
              Take {view.pendingDrawPenalty}
            </button>
          ) : null}

          {view.myHand.length === 2 && canAct ? (
            <button
              type="button"
              onClick={onCallLast}
              className="pc-touch-target rounded-full border-2 border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-1.5 text-xs font-black text-slate-950 cursor-pointer shadow-lg"
            >
              Last card
            </button>
          ) : null}

          {passDeviceMode && view.phase === 'playing' ? (
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              className="pc-touch-target inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-bold text-slate-50 cursor-pointer"
            >
              {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {revealed ? 'Hide hand' : 'Reveal hand'}
            </button>
          ) : null}
        </div>
      </div>

      {/* Challenge prompt */}
      {view.pendingChallengeTargetSeatId && canAct ? (
        <div
          className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-amber-400 bg-[#1B1206] p-3"
          role="dialog"
          aria-label="Resolve Prism +4 challenge"
        >
          <span className="text-sm font-bold text-amber-200">
            Opponent played Prism +4. Challenge bluff or accept penalty?
          </span>
          <button
            type="button"
            className="pc-btn-primary text-xs"
            onClick={() => onResolveChallenge(true)}
          >
            Challenge
          </button>
          <button
            type="button"
            className="pc-btn-secondary text-xs"
            onClick={() => onResolveChallenge(false)}
          >
            Accept +4
          </button>
        </div>
      ) : null}

      {/* Wild color chooser */}
      {wildCardId ? (
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/20 bg-black/70 p-3">
          <span className="text-xs font-bold">Choose active colour:</span>
          {(['crimson', 'cobalt', 'jade', 'gold'] as const).map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => {
                onPlayCard(wildCardId, col);
                setWildCardId(null);
              }}
              className="pc-touch-target rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer bg-black/50 text-white"
              style={{ borderColor: SUIT_META[col]?.border }}
            >
              {SUIT_META[col]?.symbol} {SUIT_META[col]?.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setWildCardId(null)}
            className="pc-touch-target rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      ) : null}

      {/* Local hand / pass-device privacy screen */}
      <div className="shrink-0 px-1 pt-2">
        {!revealed ? (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/20 bg-black/60 p-4 text-center backdrop-blur">
            <p className="text-sm font-semibold text-slate-100">
              Private hand hidden — pass device to <strong>{active?.nickname ?? 'next player'}</strong>
            </p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="pc-btn-primary text-sm"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Reveal hand
            </button>
          </div>
        ) : (
          <div
            className="flex items-end gap-1.5 sm:gap-2 overflow-x-auto pb-2 pt-3 justify-start sm:justify-center"
            role="region"
            aria-label={`Your hand (${view.myHand.length} cards)`}
          >
            {view.myHand.map((card) => {
              const playable = canAct && view.playableCardIds.includes(card.id);
              return (
                <CardFace
                  key={card.id}
                  card={card}
                  extreme={extreme}
                  selected={playable}
                  disabled={!playable}
                  onClick={() => {
                    if (card.color === 'prism') {
                      setWildCardId(card.id);
                    } else {
                      onPlayCard(card.id);
                    }
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
