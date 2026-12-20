import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bot, User } from 'lucide-react';
import {
  AVATAR_DEFINITIONS,
  GAME_MODES,
  createSecureRandomSource,
  getGameModeMeta,
  getValidSeatCounts,
  rollFairDie,
  type AvatarId,
  type GameModeId,
  type PlayerSeat,
} from '@playcircle/core';
import {
  CHESS_LEVEL_LABELS,
  chooseCardsBotAction,
  chooseChessBotActionByLevel,
  chooseLudoBotAction,
  chooseSnakesBotAction,
  type BotDifficulty,
  type ChessBotLevel,
} from '@playcircle/bots';
import { PrismCardsEngine, type PrismColor, type PrismState } from '@playcircle/game-cards';
import { chessEngine, type ChessState } from '@playcircle/game-chess';
import { ludoEngine, type LudoState } from '@playcircle/game-ludo';
import { snakesAndLaddersEngine, type SnakesState } from '@playcircle/game-snakes-ladders';
import {
  generateAiTodPrompt,
  getEligiblePrompts,
  truthOrDareEngine,
  type TodDifficulty,
  type TodGroup,
  type TodState,
} from '@playcircle/game-truth-or-dare';
import { AvatarGlyph } from '../components/AvatarGlyph.js';
import { MatchStage, type MatchTheme } from '../components/match/MatchStage.js';
import { ChessBoardView } from '../games/ChessBoardView.js';
import { LudoBoard } from '../games/LudoBoard.js';
import { PrismCardsView } from '../games/PrismCardsView.js';
import { SnakesBoard } from '../games/SnakesBoard.js';
import { TruthOrDareView } from '../games/TruthOrDareView.js';
import { useAppStore } from '../stores/useAppStore.js';

type ActiveOfflineState = SnakesState | TodState | LudoState | PrismState | ChessState;

interface SeatDraft {
  readonly seatId: string;
  readonly kind: 'human' | 'bot';
  readonly nickname: string;
  readonly avatar: AvatarId;
  readonly difficulty: BotDifficulty;
  readonly chessLevel: ChessBotLevel;
}

const DEFAULT_AVATARS: readonly AvatarId[] = ['circle', 'triangle', 'diamond', 'star', 'square', 'hexagon'];
const BOT_NAMES = ['Bot Nova', 'Bot Pixel', 'Bot Echo', 'Bot Atlas', 'Bot Orion', 'Bot Pulse'];

function buildInitialSeats(count: number, hostNickname: string, hostAvatar: AvatarId, preferComputer: boolean): SeatDraft[] {
  return Array.from({ length: count }, (_, idx) => {
    const isBot = preferComputer && idx > 0;
    return {
      seatId: `local-${idx + 1}`,
      kind: isBot ? 'bot' : 'human',
      nickname: idx === 0 ? hostNickname : isBot ? (BOT_NAMES[idx - 1] ?? `Bot ${idx}`) : `Player ${idx + 1}`,
      avatar: idx === 0 ? hostAvatar : (DEFAULT_AVATARS[idx % DEFAULT_AVATARS.length] ?? 'triangle'),
      difficulty: idx === 1 ? 'easy' : idx === 2 ? 'medium' : 'hard',
      chessLevel: 5,
    };
  });
}

export function PlayOfflinePage() {
  const [searchParams] = useSearchParams();
  const profile = useAppStore((s) => s.profile);
  const selectedMode = useAppStore((s) => s.selectedMode);
  const setSelectedMode = useAppStore((s) => s.setSelectedMode);

  const computerFilter = searchParams.get('computer') === '1';
  const urlGame = searchParams.get('game') as GameModeId | null;

  useEffect(() => {
    if (urlGame && getGameModeMeta(urlGame)) {
      setSelectedMode(urlGame);
    } else if (computerFilter && !getGameModeMeta(selectedMode)?.supportsComputers) {
      setSelectedMode('ludo');
    }
  }, [urlGame, computerFilter, selectedMode, setSelectedMode]);

  const availableModes = computerFilter
    ? GAME_MODES.filter((m) => m.supportsComputers)
    : GAME_MODES;
  const meta = getGameModeMeta(selectedMode) ?? GAME_MODES[0]!;
  const seatCounts = getValidSeatCounts(meta.id);

  const [seats, setSeats] = useState<SeatDraft[]>(() =>
    buildInitialSeats(
      meta.id === 'chess' ? 2 : Math.min(meta.maxPlayers, 2),
      profile.nickname,
      profile.avatar,
      computerFilter && meta.supportsComputers,
    ),
  );
  const [seatError, setSeatError] = useState<string | null>(null);
  const [botDelayMs, setBotDelayMs] = useState(550);
  const [todGroup, setTodGroup] = useState<TodGroup>('friends');
  const [todDifficulty, setTodDifficulty] = useState<TodDifficulty>('normal');
  const [todAdultOptIn, setTodAdultOptIn] = useState(false);
  const [state, setState] = useState<ActiveOfflineState | null>(null);

  const rng = useMemo(() => createSecureRandomSource(), []);
  const classicEngine = useMemo(() => new PrismCardsEngine('classic', rng), [rng]);
  const extremeEngine = useMemo(() => new PrismCardsEngine('extreme', rng), [rng]);

  // Keep seat count within verified bounds whenever game mode changes while preserving existing seats
  useEffect(() => {
    setSeats((prev) => {
      let targetCount = prev.length;
      if (targetCount < meta.minPlayers) targetCount = meta.minPlayers;
      if (targetCount > meta.maxPlayers) targetCount = meta.maxPlayers;
      const next: SeatDraft[] = [];
      for (let i = 0; i < targetCount; i += 1) {
        const existing = prev[i];
        if (existing) {
          next.push(
            !meta.supportsComputers && existing.kind === 'bot'
              ? { ...existing, kind: 'human', nickname: `Player ${i + 1}` }
              : existing,
          );
        } else {
          next.push({
            seatId: `local-${i + 1}`,
            kind: computerFilter && meta.supportsComputers && i > 0 ? 'bot' : 'human',
            nickname:
              computerFilter && meta.supportsComputers && i > 0
                ? (BOT_NAMES[i - 1] ?? `Bot ${i}`)
                : `Player ${i + 1}`,
            avatar: DEFAULT_AVATARS[i % DEFAULT_AVATARS.length] ?? 'triangle',
            difficulty: i === 1 ? 'easy' : i === 2 ? 'medium' : 'hard',
            chessLevel: 5,
          });
        }
      }
      return next;
    });
    setSeatError(null);
  }, [meta.id, meta.minPlayers, meta.maxPlayers, meta.supportsComputers, computerFilter]);

  // Cancellable automatic computer turn runner
  useEffect(() => {
    if (!state || state.phase !== 'playing' || !state.activeSeatId) return;
    const active = state.players.find((p) => p.seatId === state.activeSeatId);
    if (!active?.isBot) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const now = Date.now();
      const diff: BotDifficulty = active.botDifficulty ?? 'medium';

      if (state.gameId === 'snakes-and-ladders') {
        const action = chooseSnakesBotAction(
          snakesAndLaddersEngine.getPlayerView(state, active.seatId),
          rollFairDie(),
        );
        if (action) {
          const res = snakesAndLaddersEngine.applyAction(state, active.seatId, action, now);
          if (res.ok && !cancelled) setState(res.state);
        }
      } else if (state.gameId === 'ludo') {
        const action = chooseLudoBotAction(
          ludoEngine.getPlayerView(state, active.seatId),
          active.seatId,
          diff,
          rng,
          rollFairDie(),
        );
        if (action) {
          const res = ludoEngine.applyAction(state, active.seatId, action, now);
          if (res.ok && !cancelled) setState(res.state);
        }
      } else if (state.gameId === 'cards-classic' || state.gameId === 'cards-extreme') {
        const eng = state.gameId === 'cards-classic' ? classicEngine : extremeEngine;
        const action = chooseCardsBotAction(eng.getPlayerView(state, active.seatId), diff, rng);
        if (action) {
          const res = eng.applyAction(state, active.seatId, action, now);
          if (res.ok && !cancelled) setState(res.state);
        }
      } else if (state.gameId === 'chess') {
        const seatDraft = seats.find((s) => s.seatId === active.seatId);
        const level: ChessBotLevel = seatDraft?.chessLevel ?? 5;
        const action = chooseChessBotActionByLevel(
          chessEngine.getPlayerView(state, active.seatId),
          level,
          rng,
        );
        if (action) {
          const res = chessEngine.applyAction(state, active.seatId, action, now);
          if (res.ok && !cancelled) setState(res.state);
        }
      }
    }, botDelayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [state, botDelayMs, rng, classicEngine, extremeEngine, seats]);

  const resizeSeats = (count: number) => {
    setSeats((prev) => {
      const next: SeatDraft[] = [];
      for (let i = 0; i < count; i += 1) {
        const existing = prev[i];
        if (existing) {
          next.push(existing);
        } else {
          next.push({
            seatId: `local-${i + 1}`,
            kind: 'human',
            nickname: `Player ${i + 1}`,
            avatar: DEFAULT_AVATARS[i % DEFAULT_AVATARS.length] ?? 'triangle',
            difficulty: i === 1 ? 'easy' : i === 2 ? 'medium' : 'hard',
            chessLevel: 5,
          });
        }
      }
      return next;
    });
    setSeatError(null);
  };

  const updateSeat = (index: number, patch: Partial<SeatDraft>) => {
    setSeats((prev) => prev.map((seat, i) => (i === index ? { ...seat, ...patch } : seat)));
    setSeatError(null);
  };

  const startMatch = (mode: GameModeId) => {
    const modeMeta = getGameModeMeta(mode);
    if (!modeMeta) return;
    if (seats.length < modeMeta.minPlayers || seats.length > modeMeta.maxPlayers) {
      setSeatError(`${modeMeta.name} requires ${modeMeta.playersLabel}.`);
      return;
    }
    const humanCount = seats.filter((s) => s.kind === 'human').length;
    if (humanCount < 1) {
      setSeatError('At least one seat must be a Human player.');
      return;
    }
    if (!modeMeta.supportsComputers && seats.some((s) => s.kind === 'bot')) {
      setSeatError(`${modeMeta.name} accepts Human players only.`);
      return;
    }

    const players: PlayerSeat[] = seats.map((seat, idx) => ({
      seatId: seat.seatId,
      guestId: idx === 0 && seat.kind === 'human' ? profile.guestId : `local-g-${idx + 1}`,
      nickname: seat.nickname.trim() || (seat.kind === 'bot' ? `Bot ${idx + 1}` : `Player ${idx + 1}`),
      avatar: seat.avatar,
      isBot: seat.kind === 'bot',
      ...(seat.kind === 'bot' ? { botDifficulty: seat.difficulty } : {}),
      connected: true,
      ready: true,
      isHost: idx === 0,
    }));

    const now = Date.now();
    const matchId = `offline-${now.toString(36)}`;
    setSeatError(null);

    if (mode === 'snakes-and-ladders') {
      setState(snakesAndLaddersEngine.createInitialState({ matchId, players, config: {}, nowMs: now }));
    } else if (mode === 'truth-or-dare') {
      setState(
        truthOrDareEngine.createInitialState({
          matchId,
          players,
          config: {
            group: todGroup,
            requestedDifficulty: todDifficulty,
            selectorMode: 'rotating',
            totalRounds: 10,
            scoringEnabled: true,
            minPlayerAge: 18,
            adultOptIn: todAdultOptIn && (todDifficulty === 'hard' || todDifficulty === 'very-hard'),
            preferences: [],
          },
          nowMs: now,
        }),
      );
    } else if (mode === 'ludo') {
      setState(ludoEngine.createInitialState({ matchId, players, config: { preset: 'standard' }, nowMs: now }));
    } else if (mode === 'cards-classic') {
      setState(classicEngine.createInitialState({ matchId, players, config: {}, nowMs: now }));
    } else if (mode === 'cards-extreme') {
      setState(extremeEngine.createInitialState({ matchId, players, config: {}, nowMs: now }));
    } else {
      setState(chessEngine.createInitialState({ matchId, players, config: { clockPreset: 'untimed' }, nowMs: now }));
    }
  };

  if (!state) {
    return (
      <section className="pc-card p-5 space-y-5" aria-labelledby="offline-setup-heading">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 id="offline-setup-heading" className="text-xl font-extrabold">
              {computerFilter ? 'Play vs Computer' : 'Play Offline (Same Device)'}
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--pc-text-muted)' }}>
              Runs locally with zero internet required after caching.
            </p>
          </div>
          <Link to="/home" className="pc-btn-secondary text-xs no-underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Link>
        </div>

        <fieldset>
          <legend className="text-sm font-bold">Select game</legend>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {availableModes.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={selectedMode === m.id}
                onClick={() => setSelectedMode(m.id)}
                className="pc-touch-target rounded-xl border p-3 text-left cursor-pointer"
                style={{
                  backgroundColor: selectedMode === m.id ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
                  borderColor: selectedMode === m.id ? 'var(--pc-accent)' : 'var(--pc-border)',
                  color: 'var(--pc-text)',
                }}
              >
                <div className="font-bold text-sm">{m.name}</div>
                <div className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
                  {m.playersLabel} · {m.supportsComputers ? 'Human or computer' : 'Humans only'}
                </div>
              </button>
            ))}
          </div>
        </fieldset>

        {/* Verified seat count & game-specific options */}
        <div className="flex flex-wrap items-center gap-4">
          {seatCounts.length > 1 ? (
            <label className="text-sm font-semibold flex items-center gap-2">
              Seats:
              <select
                aria-label="Number of seats"
                className="pc-input w-24"
                value={seats.length}
                onChange={(e) => resizeSeats(Number(e.target.value))}
              >
                {seatCounts.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="text-sm font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
              Fixed {meta.minPlayers} seats
            </span>
          )}

          {meta.id === 'snakes-and-ladders' ? (
            <label className="text-sm font-semibold flex items-center gap-2">
              Bot speed:
              <select
                className="pc-input w-32"
                value={botDelayMs}
                onChange={(e) => setBotDelayMs(Number(e.target.value))}
              >
                <option value={200}>Fast</option>
                <option value={550}>Normal</option>
                <option value={1000}>Relaxed</option>
              </select>
            </label>
          ) : null}

          {meta.id === 'truth-or-dare' ? (
            <>
              <label className="text-sm font-semibold flex items-center gap-2">
                Group:
                <select
                  className="pc-input w-32"
                  value={todGroup}
                  onChange={(e) => setTodGroup(e.target.value as TodGroup)}
                >
                  <option value="friends">Friends</option>
                  <option value="dating">Dating</option>
                  <option value="married">Married</option>
                </select>
              </label>
              <label className="text-sm font-semibold flex items-center gap-2">
                Level:
                <select
                  className="pc-input w-32"
                  value={todDifficulty}
                  onChange={(e) => setTodDifficulty(e.target.value as TodDifficulty)}
                >
                  <option value="normal">Normal</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="very-hard">Very Hard</option>
                </select>
              </label>
              {todDifficulty === 'hard' || todDifficulty === 'very-hard' ? (
                <label className="text-xs font-semibold flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={todAdultOptIn}
                    onChange={(e) => setTodAdultOptIn(e.target.checked)}
                  />
                  18+ Spicy / Unfiltered (adults only)
                </label>
              ) : null}
            </>
          ) : null}
        </div>

        {/* Ordered per-seat configuration */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold">Seats ({seats.length})</h2>
          {seats.map((seat, idx) => (
            <div
              key={seat.seatId}
              className="pc-card-elevated flex flex-wrap items-center gap-3 p-3"
            >
              <AvatarGlyph avatar={seat.avatar} size="sm" />
              <span className="text-xs font-bold w-12">Seat {idx + 1}</span>

              <input
                type="text"
                aria-label={`Seat ${idx + 1} name`}
                className="pc-input flex-1 min-w-[130px]"
                maxLength={24}
                value={seat.nickname}
                onChange={(e) => updateSeat(idx, { nickname: e.target.value })}
              />

              <select
                aria-label={`Seat ${idx + 1} avatar`}
                className="pc-input w-28"
                value={seat.avatar}
                onChange={(e) => updateSeat(idx, { avatar: e.target.value as AvatarId })}
              >
                {AVATAR_DEFINITIONS.map((av) => (
                  <option key={av.id} value={av.id}>
                    {av.symbol} {av.label}
                  </option>
                ))}
              </select>

              {meta.supportsComputers ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Seat ${idx + 1} Human`}
                    aria-pressed={seat.kind === 'human'}
                    onClick={() => updateSeat(idx, { kind: 'human' })}
                    className="pc-touch-target inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: seat.kind === 'human' ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
                      borderColor: seat.kind === 'human' ? 'var(--pc-accent)' : 'var(--pc-border)',
                      color: 'var(--pc-text)',
                    }}
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    Human
                  </button>
                  <button
                    type="button"
                    aria-label={`Seat ${idx + 1} Computer`}
                    aria-pressed={seat.kind === 'bot'}
                    onClick={() => updateSeat(idx, { kind: 'bot' })}
                    className="pc-touch-target inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: seat.kind === 'bot' ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
                      borderColor: seat.kind === 'bot' ? 'var(--pc-accent)' : 'var(--pc-border)',
                      color: 'var(--pc-text)',
                    }}
                  >
                    <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    Computer
                  </button>
                </div>
              ) : null}

              {seat.kind === 'bot' && meta.supportsComputers && meta.id === 'chess' ? (
                <select
                  aria-label={`Seat ${idx + 1} chess level`}
                  className="pc-input w-44"
                  value={seat.chessLevel}
                  onChange={(e) =>
                    updateSeat(idx, { chessLevel: Number(e.target.value) as ChessBotLevel })
                  }
                >
                  {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl} · {CHESS_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              ) : seat.kind === 'bot' && meta.supportsComputers && meta.computerPolicy !== 'auto-roll' ? (
                <select
                  aria-label={`Seat ${idx + 1} difficulty`}
                  className="pc-input w-28"
                  value={seat.difficulty}
                  onChange={(e) => updateSeat(idx, { difficulty: e.target.value as BotDifficulty })}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              ) : null}
            </div>
          ))}
        </div>

        {seatError ? (
          <p role="alert" className="text-sm font-semibold" style={{ color: 'var(--pc-danger)' }}>
            {seatError}
          </p>
        ) : null}

        <button type="button" className="pc-btn-primary" onClick={() => startMatch(selectedMode)}>
          Start match
        </button>
      </section>
    );
  }

  const activeSeat = state.players.find((p) => p.seatId === state.activeSeatId);
  const humanCanAct = state.phase === 'playing' && !activeSeat?.isBot;

  const themeMap: Record<GameModeId, MatchTheme> = {
    'cards-classic': 'emerald',
    'cards-extreme': 'copper',
    ludo: 'lacquer',
    chess: 'study',
    'snakes-and-ladders': 'jungle',
    'truth-or-dare': 'lounge',
  };

  return (
    <MatchStage
      title={meta.name}
      subtitle="Offline · Same device"
      theme={themeMap[state.gameId]}
      rulesHint={meta.rules.yourTurn + ' ' + meta.rules.specialCases}
      onRematch={() => startMatch(state.gameId)}
      onLeave={() => setState(null)}
    >
      {state.gameId === 'snakes-and-ladders' ? (
        <SnakesBoard
          view={snakesAndLaddersEngine.getPlayerView(state, state.activeSeatId)}
          canAct={humanCanAct}
          onRoll={() => {
            if (!state.activeSeatId || !humanCanAct) return;
            const res = snakesAndLaddersEngine.applyAction(
              state,
              state.activeSeatId,
              { type: 'ROLL_DICE', resolvedRoll: rollFairDie() },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
        />
      ) : null}

      {state.gameId === 'truth-or-dare' ? (
        <TruthOrDareView
          view={truthOrDareEngine.getPlayerView(state, state.activeSeatId)}
          canAct={humanCanAct}
          onChooseType={(promptType) => {
            if (!state.activeSeatId) return;
            const generated = generateAiTodPrompt({
              group: state.config.group,
              difficulty: state.effectiveDifficulty,
              type: promptType,
              minAge: state.config.minPlayerAge,
              minPlayers: state.players.length,
              excludedTags: state.effectiveExcludedTags,
              avoidTexts: state.currentPrompt ? [state.currentPrompt.prompt] : [],
              adultOptIn: state.config.adultOptIn === true,
              rng,
              sequence: state.version,
            });
            const eligible = generated ? [] : getEligiblePrompts(state, promptType);
            const picked =
              generated?.id ?? eligible[rng.nextInt(0, Math.max(0, eligible.length - 1))]?.id ?? '';
            const res = truthOrDareEngine.applyAction(
              state,
              state.activeSeatId,
              generated
                ? { type: 'CHOOSE_TYPE', promptType, resolvedPromptId: picked, resolvedPrompt: generated }
                : { type: 'CHOOSE_TYPE', promptType, resolvedPromptId: picked },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
          onComplete={() => {
            if (!state.activeSeatId) return;
            const res = truthOrDareEngine.applyAction(state, state.activeSeatId, { type: 'COMPLETE_PROMPT' }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onSkip={() => {
            if (!state.activeSeatId) return;
            const res = truthOrDareEngine.applyAction(state, state.activeSeatId, { type: 'SKIP_PROMPT' }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onReplace={() => {
            if (!state.activeSeatId) return;
            const replaceType = state.currentPrompt?.type;
            const generated = replaceType
              ? generateAiTodPrompt({
                  group: state.config.group,
                  difficulty: state.effectiveDifficulty,
                  type: replaceType,
                  minAge: state.config.minPlayerAge,
                  minPlayers: state.players.length,
                  excludedTags: state.effectiveExcludedTags,
                  avoidTexts: state.currentPrompt ? [state.currentPrompt.prompt] : [],
                  adultOptIn: state.config.adultOptIn === true,
                  rng,
                  sequence: state.version,
                })
              : null;
            const eligible = generated ? [] : getEligiblePrompts(state, replaceType);
            const picked =
              generated?.id ?? eligible[rng.nextInt(0, Math.max(0, eligible.length - 1))]?.id ?? '';
            const res = truthOrDareEngine.applyAction(
              state,
              state.activeSeatId,
              generated
                ? { type: 'REPLACE_PROMPT', resolvedPromptId: picked, resolvedPrompt: generated }
                : { type: 'REPLACE_PROMPT', resolvedPromptId: picked },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
          onReport={(promptId) => {
            if (!state.activeSeatId) return;
            const res = truthOrDareEngine.applyAction(state, state.activeSeatId, { type: 'REPORT_PROMPT', promptId }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onRestartPool={() => {
            if (!state.activeSeatId) return;
            const res = truthOrDareEngine.applyAction(state, state.activeSeatId, { type: 'RESTART_POOL' }, Date.now());
            if (res.ok) setState(res.state);
          }}
        />
      ) : null}

      {state.gameId === 'ludo' ? (
        <LudoBoard
          view={ludoEngine.getPlayerView(state, state.activeSeatId)}
          canAct={humanCanAct}
          onRoll={() => {
            if (!state.activeSeatId || !humanCanAct) return;
            const res = ludoEngine.applyAction(
              state,
              state.activeSeatId,
              { type: 'ROLL_DICE', resolvedRoll: rollFairDie() },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
          onMoveToken={(tokenIndex) => {
            if (!state.activeSeatId || !humanCanAct) return;
            const res = ludoEngine.applyAction(
              state,
              state.activeSeatId,
              { type: 'MOVE_TOKEN', tokenIndex },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
        />
      ) : null}

      {state.gameId === 'cards-classic' || state.gameId === 'cards-extreme' ? (
        <PrismCardsView
          view={(state.gameId === 'cards-classic' ? classicEngine : extremeEngine).getPlayerView(
            state,
            state.activeSeatId,
          )}
          canAct={humanCanAct}
          passDeviceMode
          onPlayCard={(cardId, chosenColor?: PrismColor) => {
            if (!state.activeSeatId || !humanCanAct) return;
            const eng = state.gameId === 'cards-classic' ? classicEngine : extremeEngine;
            const res = eng.applyAction(
              state,
              state.activeSeatId,
              { type: 'PLAY_CARD', cardId, ...(chosenColor ? { chosenColor } : {}) },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
          onDrawCard={() => {
            if (!state.activeSeatId || !humanCanAct) return;
            const eng = state.gameId === 'cards-classic' ? classicEngine : extremeEngine;
            const res = eng.applyAction(state, state.activeSeatId, { type: 'DRAW_CARD' }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onCallLast={() => {
            if (!state.activeSeatId) return;
            const eng = state.gameId === 'cards-classic' ? classicEngine : extremeEngine;
            const res = eng.applyAction(state, state.activeSeatId, { type: 'CALL_LAST' }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onResolveChallenge={(challenge) => {
            if (!state.activeSeatId) return;
            const eng = state.gameId === 'cards-classic' ? classicEngine : extremeEngine;
            const res = eng.applyAction(
              state,
              state.activeSeatId,
              { type: 'RESOLVE_CHALLENGE', challenge },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
        />
      ) : null}

      {state.gameId === 'chess' ? (
        <ChessBoardView
          view={chessEngine.getPlayerView(state, state.activeSeatId)}
          canAct={humanCanAct}
          onMove={(from, to, promotion) => {
            if (!state.activeSeatId || !humanCanAct) return;
            const res = chessEngine.applyAction(
              state,
              state.activeSeatId,
              { type: 'MOVE', from, to, ...(promotion ? { promotion } : {}) },
              Date.now(),
            );
            if (res.ok) setState(res.state);
          }}
          onResign={() => {
            if (!state.activeSeatId) return;
            const res = chessEngine.applyAction(state, state.activeSeatId, { type: 'RESIGN' }, Date.now());
            if (res.ok) setState(res.state);
          }}
          onClaimDraw={(reason) => {
            if (!state.activeSeatId) return;
            const res = chessEngine.applyAction(state, state.activeSeatId, { type: 'CLAIM_DRAW', reason }, Date.now());
            if (res.ok) setState(res.state);
          }}
        />
      ) : null}
    </MatchStage>
  );
}
