import type { BaseGameState } from '@playcircle/core';

export type TodGroup = 'friends' | 'dating' | 'married';
export type TodDifficulty = 'normal' | 'medium' | 'hard' | 'very-hard';
export type TodPromptType = 'truth' | 'dare';
export type TodSelectorMode = 'rotating' | 'random' | 'bottle' | 'wheel';

export type TodPromptSource = 'pack' | 'ai-local' | 'ai-live';

export interface TodPrompt {
  readonly id: string;
  readonly group: TodGroup;
  readonly difficulty: TodDifficulty;
  readonly type: TodPromptType;
  readonly prompt: string;
  readonly minAge: number;
  readonly minPlayers: number;
  readonly durationSec?: number;
  readonly tags: readonly string[];
  readonly language: 'en';
  readonly source?: TodPromptSource;
}

export interface PlayerComfortPreference {
  readonly seatId: string;
  readonly maxDifficulty: TodDifficulty;
  readonly excludedTags: readonly string[];
  readonly adultOptIn: boolean;
}

export interface TodConfig {
  readonly group: TodGroup;
  readonly requestedDifficulty: TodDifficulty;
  readonly selectorMode: TodSelectorMode;
  readonly totalRounds: number;
  readonly scoringEnabled: boolean;
  readonly minPlayerAge: number;
  /** Explicit 18+ opt-in for spicier/bolder deep prompts on Hard & Very Hard only. */
  readonly adultOptIn?: boolean;
  readonly preferences: readonly PlayerComfortPreference[];
}

export interface TodState extends BaseGameState {
  readonly gameId: 'truth-or-dare';
  readonly config: TodConfig;
  readonly effectiveDifficulty: TodDifficulty;
  readonly effectiveExcludedTags: readonly string[];
  readonly round: number;
  readonly currentPrompt: TodPrompt | null;
  readonly shownPromptIds: readonly string[];
  readonly hiddenPromptIds: readonly string[];
  readonly reportedPromptIds: readonly string[];
  readonly scores: Readonly<Record<string, number>>;
  readonly turnPhase: 'choosing' | 'responding' | 'exhausted';
}

export type TodAction =
  | {
      readonly type: 'CHOOSE_TYPE';
      readonly promptType: TodPromptType;
      readonly resolvedPromptId: string;
      readonly resolvedPrompt?: TodPrompt;
    }
  | { readonly type: 'COMPLETE_PROMPT' }
  | { readonly type: 'SKIP_PROMPT' }
  | {
      readonly type: 'REPLACE_PROMPT';
      readonly resolvedPromptId: string;
      readonly resolvedPrompt?: TodPrompt;
    }
  | { readonly type: 'REPORT_PROMPT'; readonly promptId: string }
  | { readonly type: 'RESTART_POOL' }
  | { readonly type: 'END_GAME' };

export interface TodPlayerView {
  readonly matchId: string;
  readonly gameId: 'truth-or-dare';
  readonly version: number;
  readonly phase: TodState['phase'];
  readonly players: TodState['players'];
  readonly activeSeatId: string | null;
  readonly group: TodGroup;
  /** Group ceiling computed privately; never reveals who set the limit. */
  readonly effectiveDifficulty: TodDifficulty;
  readonly round: number;
  readonly totalRounds: number;
  readonly turnPhase: TodState['turnPhase'];
  readonly currentPrompt: TodPrompt | null;
  readonly remainingPromptCount: number;
  readonly scores: Readonly<Record<string, number>>;
  readonly scoringEnabled: boolean;
  readonly result: TodState['result'];
}
