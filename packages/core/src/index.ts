export * from './avatars.js';
export * from './modes.js';
export * from './errors.js';
export * from './random.js';
export * from './engine.js';

export type ThemeMode = 'dark' | 'light';
export type LocaleCode = 'en';

export type ConnectionState = 'online' | 'offline';

export type CacheReadinessStatus = 'checking' | 'ready' | 'incomplete' | 'unsupported' | 'error';

export interface CacheReadinessReport {
  readonly status: CacheReadinessStatus;
  readonly checkedAt: number;
  readonly cachedAssetCount: number;
  readonly requiredAssetCount: number;
  readonly missingAssets: readonly string[];
  readonly serviceWorkerActive: boolean;
  readonly message: string;
}

export interface GuestProfile {
  readonly guestId: string;
  readonly nickname: string;
  readonly avatar: import('./avatars.js').AvatarId;
  readonly locale: LocaleCode;
  readonly theme: ThemeMode;
  readonly reducedMotion: boolean;
  readonly musicEnabled: boolean;
  readonly effectsEnabled: boolean;
  readonly vibrationEnabled: boolean;
  readonly updatedAt: number;
}

export interface SaveSnapshot<TState = unknown> {
  readonly revision: number;
  readonly state: TState;
  readonly savedAt: number;
}

export interface TestSavePayload {
  readonly kind: 'v01-shell-check';
  readonly note: string;
  readonly selectedMode: import('./modes.js').GameModeId;
  readonly counter: number;
}

export interface GameSaveRecord<TState = TestSavePayload> {
  readonly matchId: string;
  readonly ownerGuestId: string;
  readonly gameId: import('./modes.js').GameModeId;
  readonly localPlayerIds: readonly string[];
  readonly schemaVersion: number;
  readonly rulesVersion: number;
  readonly updatedAt: number;
  readonly current: SaveSnapshot<TState>;
  readonly previous: SaveSnapshot<TState> | null;
}

export const DEFAULT_GUEST_NICKNAME = 'Guest';
export const DEFAULT_SCHEMA_VERSION = 1;
export const DEFAULT_RULES_VERSION = 1;
export const PROTOCOL_VERSION = '1.0.0';
export const MAX_EVENT_PAYLOAD_BYTES = 16 * 1024;
export const V01_TEST_SAVE_MATCH_ID = 'v01-shell-test-save';

export function createGuestId(nowMs: number = Date.now()): string {
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return `guest-${nowMs.toString(36)}-${randomSuffix}`;
}

export function createDefaultGuestProfile(nowMs: number = Date.now()): GuestProfile {
  return {
    guestId: createGuestId(nowMs),
    nickname: DEFAULT_GUEST_NICKNAME,
    avatar: 'circle',
    locale: 'en',
    theme: 'dark',
    reducedMotion: false,
    musicEnabled: true,
    effectsEnabled: true,
    vibrationEnabled: true,
    updatedAt: nowMs,
  };
}
