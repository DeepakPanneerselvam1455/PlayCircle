import { createSecureRandomSource } from '@playcircle/core';
import type {
  EngineOutcome,
  EngineValidationResult,
  GameEngine,
  GameResult,
  PlayerSeat,
} from '@playcircle/core';
import { ALL_PROMPTS } from './prompts.js';
import { isSafePromptText } from './generator.js';
import type {
  PlayerComfortPreference,
  TodAction,
  TodConfig,
  TodDifficulty,
  TodPlayerView,
  TodPrompt,
  TodState,
} from './types.js';

const DIFFICULTY_RANK: Readonly<Record<TodDifficulty, number>> = {
  normal: 0,
  medium: 1,
  hard: 2,
  'very-hard': 3,
};

const RANK_TO_DIFFICULTY: readonly TodDifficulty[] = ['normal', 'medium', 'hard', 'very-hard'];

const DIFFICULTY_POINTS: Readonly<Record<TodDifficulty, number>> = {
  normal: 10,
  medium: 20,
  hard: 30,
  'very-hard': 50,
};

export function computeEffectiveDifficulty(
  requested: TodDifficulty,
  preferences: readonly PlayerComfortPreference[],
  minPlayerAge: number,
): TodDifficulty {
  let lowest = DIFFICULTY_RANK[requested];
  for (const pref of preferences) {
    const prefRank = DIFFICULTY_RANK[pref.maxDifficulty];
    if (prefRank < lowest) lowest = prefRank;
    if (!pref.adultOptIn && lowest >= DIFFICULTY_RANK['very-hard']) {
      lowest = DIFFICULTY_RANK.hard;
    }
  }
  if (minPlayerAge < 18 && lowest > DIFFICULTY_RANK.normal) {
    lowest = DIFFICULTY_RANK.normal;
  }
  return RANK_TO_DIFFICULTY[lowest] ?? 'normal';
}

export function computeExcludedTags(
  preferences: readonly PlayerComfortPreference[],
): string[] {
  const tags = new Set<string>();
  for (const pref of preferences) {
    for (const tag of pref.excludedTags) {
      tags.add(tag);
    }
  }
  return [...tags].sort();
}

export function isPromptAllowedForState(
  state: Pick<
    TodState,
    'config' | 'effectiveDifficulty' | 'effectiveExcludedTags' | 'hiddenPromptIds' | 'players'
  >,
  prompt: TodPrompt,
  expectedType?: TodPrompt['type'],
): boolean {
  const maxRank = DIFFICULTY_RANK[state.effectiveDifficulty];
  const excluded = new Set(state.effectiveExcludedTags);
  if (prompt.group !== state.config.group) return false;
  if (expectedType && prompt.type !== expectedType) return false;
  if (DIFFICULTY_RANK[prompt.difficulty] > maxRank) return false;
  if (prompt.minAge > state.config.minPlayerAge) return false;
  if (prompt.minPlayers > state.players.length) return false;
  if (state.hiddenPromptIds.includes(prompt.id)) return false;
  if (prompt.tags.some((t) => excluded.has(t))) return false;
  if (!isSafePromptText(prompt.prompt)) return false;
  return true;
}

export function getEligiblePrompts(
  state: Pick<
    TodState,
    'config' | 'effectiveDifficulty' | 'effectiveExcludedTags' | 'shownPromptIds' | 'hiddenPromptIds' | 'players'
  >,
  promptType?: TodPrompt['type'],
): TodPrompt[] {
  const maxRank = DIFFICULTY_RANK[state.effectiveDifficulty];
  const excluded = new Set(state.effectiveExcludedTags);
  const blocked = new Set([...state.shownPromptIds, ...state.hiddenPromptIds]);

  return ALL_PROMPTS.filter((p) => {
    if (p.group !== state.config.group) return false;
    if (promptType && p.type !== promptType) return false;
    if (DIFFICULTY_RANK[p.difficulty] > maxRank) return false;
    if (p.minAge > state.config.minPlayerAge) return false;
    if (p.minPlayers > state.players.length) return false;
    if (blocked.has(p.id)) return false;
    if (p.tags.some((t) => excluded.has(t))) return false;
    return true;
  });
}

function nextSeat(state: TodState, currentSeatId: string | null): string | null {
  if (state.config.selectorMode === 'bottle' || state.config.selectorMode === 'random') {
    const eligible = state.players.filter(player => player.seatId !== currentSeatId);
    return eligible[createSecureRandomSource().nextInt(0, eligible.length - 1)]?.seatId ?? null;
  }
  const idx = state.players.findIndex((p) => p.seatId === currentSeatId);
  if (idx === -1) return state.players[0]?.seatId ?? null;
  return state.players[(idx + 1) % state.players.length]?.seatId ?? null;
}

function buildResult(state: TodState, finishedAt: number): GameResult {
  const sorted = [...state.players].sort(
    (a, b) => (state.scores[b.seatId] ?? 0) - (state.scores[a.seatId] ?? 0),
  );
  return {
    matchId: state.matchId,
    gameId: 'truth-or-dare',
    reason: 'COMPLETED',
    finishedAt,
    durationMs: Math.max(0, finishedAt - state.startedAt),
    placements: sorted.map((p, i) => ({
      seatId: p.seatId,
      guestId: p.guestId,
      nickname: p.nickname,
      place: i + 1,
      score: state.scores[p.seatId] ?? 0,
    })),
  };
}

export class TruthOrDareEngine
  implements GameEngine<TodState, TodAction, TodConfig, TodPlayerView>
{
  readonly gameId = 'truth-or-dare' as const;
  readonly rulesVersion = 1;

  createInitialState(params: {
    matchId: string;
    players: readonly PlayerSeat[];
    config: TodConfig;
    nowMs: number;
  }): TodState {
    if (params.players.length < 2) {
      throw new Error('Truth or Dare requires at least 2 players.');
    }

    const effectiveDifficulty = computeEffectiveDifficulty(
      params.config.requestedDifficulty,
      params.config.preferences,
      params.config.minPlayerAge,
    );
    const effectiveExcludedTags = computeExcludedTags(params.config.preferences);
    const scores: Record<string, number> = {};
    for (const p of params.players) {
      scores[p.seatId] = 0;
    }

    return {
      matchId: params.matchId,
      gameId: 'truth-or-dare',
      rulesVersion: this.rulesVersion,
      version: 0,
      phase: 'playing',
      players: params.players,
      activeSeatId: params.config.selectorMode === 'bottle' || params.config.selectorMode === 'random'
        ? params.players[createSecureRandomSource().nextInt(0, params.players.length - 1)]!.seatId
        : params.players[0]?.seatId ?? null,
      startedAt: params.nowMs,
      updatedAt: params.nowMs,
      result: null,
      config: params.config,
      effectiveDifficulty,
      effectiveExcludedTags,
      round: 1,
      currentPrompt: null,
      shownPromptIds: [],
      hiddenPromptIds: [],
      reportedPromptIds: [],
      scores,
      turnPhase: 'choosing',
    };
  }

  validateAction(state: TodState, seatId: string, action: TodAction): EngineValidationResult {
    if (state.phase !== 'playing') {
      return { ok: false, code: 'MATCH_FINISHED', message: 'Session has ended.' };
    }
    if (action.type === 'REPORT_PROMPT' || action.type === 'END_GAME' || action.type === 'RESTART_POOL') {
      return { ok: true };
    }
    if (state.activeSeatId !== seatId) {
      return { ok: false, code: 'WRONG_TURN', message: 'It is another player’s turn.' };
    }
    if (action.type === 'CHOOSE_TYPE' && state.turnPhase !== 'choosing') {
      return { ok: false, code: 'INVALID_ACTION', message: 'Already viewing a prompt.' };
    }
    if (
      (action.type === 'COMPLETE_PROMPT' ||
        action.type === 'SKIP_PROMPT' ||
        action.type === 'REPLACE_PROMPT') &&
      state.turnPhase !== 'responding'
    ) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Choose Truth or Dare first.' };
    }
    return { ok: true };
  }

  getLegalActions(state: TodState, seatId: string): readonly TodAction[] {
    if (state.phase !== 'playing' || state.activeSeatId !== seatId) return [];
    if (state.turnPhase === 'choosing') {
      return [
        { type: 'CHOOSE_TYPE', promptType: 'truth', resolvedPromptId: '' },
        { type: 'CHOOSE_TYPE', promptType: 'dare', resolvedPromptId: '' },
      ];
    }
    if (state.turnPhase === 'responding') {
      return [{ type: 'COMPLETE_PROMPT' }, { type: 'SKIP_PROMPT' }];
    }
    return [{ type: 'RESTART_POOL' }, { type: 'END_GAME' }];
  }

  applyAction(
    state: TodState,
    seatId: string,
    action: TodAction,
    nowMs: number,
  ): EngineOutcome<TodState> {
    const check = this.validateAction(state, seatId, action);
    if (!check.ok) {
      return { ok: false, code: check.code ?? 'INVALID_ACTION', message: check.message ?? 'Invalid action.' };
    }

    if (action.type === 'END_GAME') {
      const done: TodState = {
        ...state,
        version: state.version + 1,
        phase: 'finished',
        activeSeatId: null,
        updatedAt: nowMs,
      };
      return { ok: true, state: { ...done, result: buildResult(done, nowMs) }, events: [] };
    }

    if (action.type === 'REPORT_PROMPT') {
      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          hiddenPromptIds: state.hiddenPromptIds.includes(action.promptId)
            ? state.hiddenPromptIds
            : [...state.hiddenPromptIds, action.promptId],
          reportedPromptIds: state.reportedPromptIds.includes(action.promptId)
            ? state.reportedPromptIds
            : [...state.reportedPromptIds, action.promptId],
        },
        events: [],
      };
    }

    if (action.type === 'RESTART_POOL') {
      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          shownPromptIds: [],
          turnPhase: 'choosing',
          currentPrompt: null,
        },
        events: [],
      };
    }

    if (action.type === 'CHOOSE_TYPE' || action.type === 'REPLACE_PROMPT') {
      const pType = action.type === 'CHOOSE_TYPE' ? action.promptType : state.currentPrompt?.type;
      let chosen: TodPrompt | undefined;

      if (action.resolvedPrompt) {
        if (!isPromptAllowedForState(state, action.resolvedPrompt, pType)) {
          return {
            ok: false,
            code: 'INVALID_ACTION',
            message: 'Generated prompt does not satisfy current comfort and safety filters.',
          };
        }
        chosen = action.resolvedPrompt;
      } else {
        const eligible = getEligiblePrompts(state, pType);
        if (eligible.length === 0) {
          return {
            ok: true,
            state: {
              ...state,
              version: state.version + 1,
              updatedAt: nowMs,
              currentPrompt: null,
              turnPhase: 'exhausted',
            },
            events: [],
          };
        }
        chosen = eligible.find((p) => p.id === action.resolvedPromptId) ?? eligible[0];
      }

      if (!chosen) {
        return { ok: false, code: 'INVALID_ACTION', message: 'No eligible prompt found.' };
      }

      return {
        ok: true,
        state: {
          ...state,
          version: state.version + 1,
          updatedAt: nowMs,
          currentPrompt: chosen,
          shownPromptIds: [...state.shownPromptIds, chosen.id],
          turnPhase: 'responding',
        },
        events: [],
      };
    }

    // COMPLETE_PROMPT or SKIP_PROMPT (voluntary skip ALWAYS scores 0 penalty!)
    const isComplete = action.type === 'COMPLETE_PROMPT';
    const isNonSensitive =
      state.currentPrompt !== null && !state.currentPrompt.tags.includes('adult-opt-in');
    const award =
      isComplete && state.config.scoringEnabled && isNonSensitive && state.currentPrompt
        ? DIFFICULTY_POINTS[state.currentPrompt.difficulty]
        : 0;

    const nextScores = {
      ...state.scores,
      [seatId]: (state.scores[seatId] ?? 0) + award,
    };

    const nextRound = state.round + 1;
    const finished = nextRound > state.config.totalRounds;
    const updated: TodState = {
      ...state,
      version: state.version + 1,
      updatedAt: nowMs,
      phase: finished ? 'finished' : 'playing',
      activeSeatId: finished ? null : nextSeat(state, seatId),
      round: finished ? state.round : nextRound,
      currentPrompt: null,
      turnPhase: 'choosing',
      scores: nextScores,
    };

    return {
      ok: true,
      state: finished ? { ...updated, result: buildResult(updated, nowMs) } : updated,
      events: [],
    };
  }

  getPlayerView(state: TodState, _seatId: string | null): TodPlayerView {
    // Notice: effectiveExcludedTags and individual player preferences are NEVER exposed
    return {
      matchId: state.matchId,
      gameId: state.gameId,
      version: state.version,
      phase: state.phase,
      players: state.players,
      activeSeatId: state.activeSeatId,
      group: state.config.group,
      effectiveDifficulty: state.effectiveDifficulty,
      round: state.round,
      totalRounds: state.config.totalRounds,
      turnPhase: state.turnPhase,
      currentPrompt: state.currentPrompt,
      remainingPromptCount: getEligiblePrompts(state).length,
      scores: state.scores,
      scoringEnabled: state.config.scoringEnabled,
      result: state.result,
    };
  }

  isGameOver(state: TodState): boolean {
    return state.phase === 'finished';
  }

  calculateResult(state: TodState): GameResult | null {
    return state.result;
  }

  serializeState(state: TodState): string {
    return JSON.stringify(state);
  }

  restoreState(serialized: string): TodState {
    return JSON.parse(serialized) as TodState;
  }
}

export const truthOrDareEngine = new TruthOrDareEngine();
