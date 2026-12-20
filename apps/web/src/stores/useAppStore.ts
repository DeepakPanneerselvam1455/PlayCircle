import { create } from 'zustand';
import {
  DEFAULT_GUEST_NICKNAME,
  createDefaultGuestProfile,
  type AvatarId,
  type CacheReadinessReport,
  type ConnectionState,
  type GameModeId,
  type GuestProfile,
  type ThemeMode,
} from '@playcircle/core';
import { NicknameSchema, type ValidatedTestSaveRecord } from '@playcircle/protocol';
import {
  PlayCircleDatabase,
  clearAllLocalData,
  clearTestSave,
  loadOrCreateGuestProfile,
  loadTestSave,
  saveGuestProfile,
  writeTestSave,
} from '@playcircle/storage';
import { checkOfflineCacheReadiness } from '../services/cache-readiness.js';
import type { InstallPromptEvent } from '../services/pwa.js';

export interface SaveWarningState {
  readonly message: string;
  readonly lastSavedAt: number | null;
  readonly retryKind: 'profile' | 'test-save' | null;
  readonly pendingProfile?: GuestProfile;
  readonly pendingNote?: string;
}

interface AppStoreState {
  readonly initialized: boolean;
  readonly profile: GuestProfile;
  readonly selectedMode: GameModeId;
  readonly testSave: ValidatedTestSaveRecord | null;
  readonly connection: ConnectionState;
  readonly cacheReport: CacheReadinessReport;
  readonly saveWarning: SaveWarningState | null;
  readonly announcement: string;
  readonly simulateWriteFailure: boolean;
  readonly installPrompt: InstallPromptEvent | null;
  readonly updateAvailable: boolean;
  readonly applyUpdate: (() => Promise<void>) | null;
  readonly lastSavedAt: number | null;

  initialize: () => Promise<void>;
  setConnection: (connection: ConnectionState) => void;
  setSelectedMode: (mode: GameModeId) => void;
  updateNickname: (rawNickname: string) => Promise<{ ok: boolean; error?: string }>;
  updateAvatar: (avatar: AvatarId) => Promise<void>;
  updateTheme: (theme: ThemeMode) => Promise<void>;
  toggleSetting: (
    key: 'reducedMotion' | 'musicEnabled' | 'effectsEnabled' | 'vibrationEnabled',
  ) => Promise<void>;
  setSimulateWriteFailure: (enabled: boolean) => void;
  saveTestCheckpoint: (note: string) => Promise<boolean>;
  removeTestSave: () => Promise<void>;
  resetAllLocalData: () => Promise<void>;
  retryLastFailedSave: () => Promise<void>;
  dismissSaveWarning: () => void;
  verifyOfflineCache: () => Promise<void>;
  setInstallPrompt: (event: InstallPromptEvent | null) => void;
  triggerInstall: () => Promise<boolean>;
  setUpdateAvailable: (applyUpdate: () => Promise<void>) => void;
  announce: (message: string) => void;
}

let dbInstance: PlayCircleDatabase | null = null;

function getDb(): PlayCircleDatabase {
  if (!dbInstance) {
    dbInstance = new PlayCircleDatabase();
  }
  return dbInstance;
}

function applyDocumentPreferences(profile: GuestProfile): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = profile.theme;
  document.documentElement.dataset.reducedMotion = profile.reducedMotion ? 'true' : 'false';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', profile.theme === 'light' ? '#F1F5F9' : '#0B1020');
  }
}

const initialProfile = createDefaultGuestProfile();

export const useAppStore = create<AppStoreState>((set, get) => ({
  initialized: false,
  profile: initialProfile,
  selectedMode: 'snakes-and-ladders',
  testSave: null,
  connection: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online',
  cacheReport: {
    status: 'checking',
    checkedAt: Date.now(),
    cachedAssetCount: 0,
    requiredAssetCount: 6,
    missingAssets: [],
    serviceWorkerActive: false,
    message: 'Checking offline cache readiness…',
  },
  saveWarning: null,
  announcement: '',
  simulateWriteFailure: false,
  installPrompt: null,
  updateAvailable: false,
  applyUpdate: null,
  lastSavedAt: null,

  async initialize() {
    if (get().initialized) return;

    const db = getDb();
    const [profileResult, saveResult] = await Promise.all([
      loadOrCreateGuestProfile(db),
      loadTestSave(db),
    ]);

    let nextProfile = get().profile;
    let nextWarning: SaveWarningState | null = null;
    let nextTestSave: ValidatedTestSaveRecord | null = null;
    let nextMode: GameModeId = get().selectedMode;

    if (profileResult.ok) {
      nextProfile = profileResult.value;
      if (profileResult.warning) {
        nextWarning = {
          message: profileResult.warning,
          lastSavedAt: nextProfile.updatedAt,
          retryKind: null,
        };
      }
    } else {
      nextWarning = {
        message: profileResult.error.message,
        lastSavedAt: null,
        retryKind: null,
      };
    }

    if (saveResult.ok) {
      nextTestSave = saveResult.value;
      if (saveResult.value) {
        nextMode = saveResult.value.current.state.selectedMode;
      }
      if (saveResult.warning && !nextWarning) {
        nextWarning = {
          message: saveResult.warning,
          lastSavedAt: saveResult.value?.current.savedAt ?? null,
          retryKind: null,
        };
      }
    } else if (!nextWarning) {
      nextWarning = {
        message: saveResult.error.message,
        lastSavedAt: null,
        retryKind: null,
      };
    }

    applyDocumentPreferences(nextProfile);

    set({
      initialized: true,
      profile: nextProfile,
      testSave: nextTestSave,
      selectedMode: nextMode,
      saveWarning: nextWarning,
      lastSavedAt: nextTestSave?.current.savedAt ?? nextProfile.updatedAt,
    });

    await get().verifyOfflineCache();
  },

  setConnection(connection) {
    set({
      connection,
      announcement:
        connection === 'offline'
          ? 'You are now offline. Cached shell remains available.'
          : 'Internet connection restored.',
    });
  },

  setSelectedMode(mode) {
    set({
      selectedMode: mode,
      announcement: `Selected preview mode: ${mode}.`,
    });
  },

  async updateNickname(rawNickname) {
    const parsed = NicknameSchema.safeParse(rawNickname);
    if (!parsed.success) {
      const error = parsed.error.issues[0]?.message ?? 'Invalid nickname.';
      set({ announcement: error });
      return { ok: false, error };
    }

    const current = get().profile;
    const candidate: GuestProfile = { ...current, nickname: parsed.data };
    const result = await saveGuestProfile(getDb(), candidate, {
      simulateFailure: get().simulateWriteFailure,
    });

    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: result.error.lastSavedAt ?? current.updatedAt,
          retryKind: 'profile',
          pendingProfile: candidate,
        },
        announcement: result.error.message,
      });
      return { ok: false, error: result.error.message };
    }

    applyDocumentPreferences(result.value);
    set({
      profile: result.value,
      saveWarning: null,
      lastSavedAt: result.value.updatedAt,
      announcement: `Nickname saved as ${result.value.nickname}.`,
    });
    return { ok: true };
  },

  async updateAvatar(avatar) {
    const current = get().profile;
    const candidate: GuestProfile = { ...current, avatar };
    const result = await saveGuestProfile(getDb(), candidate, {
      simulateFailure: get().simulateWriteFailure,
    });

    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: result.error.lastSavedAt ?? current.updatedAt,
          retryKind: 'profile',
          pendingProfile: candidate,
        },
        announcement: result.error.message,
      });
      return;
    }

    set({
      profile: result.value,
      saveWarning: null,
      lastSavedAt: result.value.updatedAt,
      announcement: `Avatar changed to ${avatar}.`,
    });
  },

  async updateTheme(theme) {
    const current = get().profile;
    const candidate: GuestProfile = { ...current, theme };
    // Apply visually right away only after save? Keep honest: apply on save success, warn on failure.
    const result = await saveGuestProfile(getDb(), candidate, {
      simulateFailure: get().simulateWriteFailure,
    });

    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: result.error.lastSavedAt ?? current.updatedAt,
          retryKind: 'profile',
          pendingProfile: candidate,
        },
        announcement: result.error.message,
      });
      return;
    }

    applyDocumentPreferences(result.value);
    set({
      profile: result.value,
      saveWarning: null,
      lastSavedAt: result.value.updatedAt,
      announcement: `Theme switched to ${theme} mode.`,
    });
  },

  async toggleSetting(key) {
    const current = get().profile;
    const nextValue = !current[key];
    const candidate: GuestProfile = { ...current, [key]: nextValue };

    const result = await saveGuestProfile(getDb(), candidate, {
      simulateFailure: get().simulateWriteFailure,
    });

    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: result.error.lastSavedAt ?? current.updatedAt,
          retryKind: 'profile',
          pendingProfile: candidate,
        },
        announcement: result.error.message,
      });
      return;
    }

    applyDocumentPreferences(result.value);
    set({
      profile: result.value,
      saveWarning: null,
      lastSavedAt: result.value.updatedAt,
      announcement: `${key} turned ${nextValue ? 'on' : 'off'}.`,
    });
  },

  setSimulateWriteFailure(enabled) {
    set({
      simulateWriteFailure: enabled,
      announcement: enabled
        ? 'Simulated save failure enabled for diagnostics.'
        : 'Simulated save failure disabled.',
    });
  },

  async saveTestCheckpoint(note) {
    const { profile, selectedMode, testSave, simulateWriteFailure } = get();
    const nextCounter = (testSave?.current.state.counter ?? 0) + 1;
    const trimmedNote = note.trim().slice(0, 120) || `Test save #${nextCounter}`;

    const result = await writeTestSave(
      getDb(),
      profile.guestId,
      {
        kind: 'v01-shell-check',
        note: trimmedNote,
        selectedMode,
        counter: nextCounter,
      },
      {
        simulateFailure: simulateWriteFailure,
        selectedMode,
      },
    );

    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: result.error.lastSavedAt ?? testSave?.current.savedAt ?? null,
          retryKind: 'test-save',
          pendingNote: trimmedNote,
        },
        announcement: result.error.message,
      });
      return false;
    }

    set({
      testSave: result.value,
      saveWarning: null,
      lastSavedAt: result.value.current.savedAt,
      announcement: `Local test save revision ${result.value.current.revision} committed.`,
    });
    return true;
  },

  async removeTestSave() {
    const result = await clearTestSave(getDb());
    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: get().testSave?.current.savedAt ?? null,
          retryKind: null,
        },
        announcement: result.error.message,
      });
      return;
    }
    set({
      testSave: null,
      saveWarning: null,
      announcement: 'Local test save cleared.',
    });
  },

  async resetAllLocalData() {
    const result = await clearAllLocalData(getDb());
    if (!result.ok) {
      set({
        saveWarning: {
          message: result.error.message,
          lastSavedAt: get().lastSavedAt,
          retryKind: null,
        },
        announcement: result.error.message,
      });
      return;
    }

    const fresh = createDefaultGuestProfile();
    const saved = await saveGuestProfile(getDb(), fresh);
    const nextProfile = saved.ok ? saved.value : fresh;
    applyDocumentPreferences(nextProfile);

    set({
      profile: { ...nextProfile, nickname: DEFAULT_GUEST_NICKNAME },
      testSave: null,
      selectedMode: 'snakes-and-ladders',
      saveWarning: null,
      simulateWriteFailure: false,
      lastSavedAt: nextProfile.updatedAt,
      announcement: 'All local guest data was cleared and reset.',
    });
  },

  async retryLastFailedSave() {
    const warning = get().saveWarning;
    if (!warning) return;

    if (warning.retryKind === 'profile' && warning.pendingProfile) {
      const result = await saveGuestProfile(getDb(), warning.pendingProfile, {
        simulateFailure: get().simulateWriteFailure,
      });
      if (!result.ok) {
        set({
          saveWarning: {
            ...warning,
            message: result.error.message,
          },
          announcement: result.error.message,
        });
        return;
      }
      applyDocumentPreferences(result.value);
      set({
        profile: result.value,
        saveWarning: null,
        lastSavedAt: result.value.updatedAt,
        announcement: 'Retry succeeded. Profile settings saved.',
      });
      return;
    }

    if (warning.retryKind === 'test-save') {
      await get().saveTestCheckpoint(warning.pendingNote ?? 'Retried test save');
    }
  },

  dismissSaveWarning() {
    set({ saveWarning: null });
  },

  async verifyOfflineCache() {
    const report = await checkOfflineCacheReadiness();
    set({ cacheReport: report });
  },

  setInstallPrompt(event) {
    set({ installPrompt: event });
  },

  async triggerInstall() {
    const promptEvent = get().installPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    set({
      installPrompt: null,
      announcement:
        choice.outcome === 'accepted'
          ? 'PlayCircle installation accepted.'
          : 'PlayCircle installation dismissed.',
    });
    return choice.outcome === 'accepted';
  },

  setUpdateAvailable(applyUpdate) {
    set({
      updateAvailable: true,
      applyUpdate,
      announcement: 'An updated offline shell is ready to apply.',
    });
  },

  announce(message) {
    set({ announcement: message });
  },
}));
