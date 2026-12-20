import {
  DEFAULT_RULES_VERSION,
  DEFAULT_SCHEMA_VERSION,
  V01_TEST_SAVE_MATCH_ID,
  createDefaultGuestProfile,
  type GameModeId,
  type GuestProfile,
  type TestSavePayload,
} from '@playcircle/core';
import {
  GuestProfileSchema,
  TestSavePayloadSchema,
  TestSaveRecordSchema,
  TestSaveSnapshotSchema,
  type ValidatedTestSaveRecord,
} from '@playcircle/protocol';
import type { PlayCircleDatabase } from './index.js';

export type StorageErrorCode =
  | 'VALIDATION_FAILED'
  | 'QUOTA_OR_WRITE_FAILED'
  | 'CORRUPT_SAVE'
  | 'STALE_REVISION'
  | 'UNAVAILABLE';

export class StorageOperationError extends Error {
  readonly code: StorageErrorCode;
  readonly lastSavedAt: number | null;

  constructor(code: StorageErrorCode, message: string, lastSavedAt: number | null = null) {
    super(message);
    this.name = 'StorageOperationError';
    this.code = code;
    this.lastSavedAt = lastSavedAt;
  }
}

export interface SaveResult<T> {
  readonly ok: true;
  readonly value: T;
  readonly recoveredFromPrevious?: boolean;
  readonly warning?: string;
}

export interface SaveFailure {
  readonly ok: false;
  readonly error: StorageOperationError;
}

export type StorageResult<T> = SaveResult<T> | SaveFailure;

export interface WriteOptions {
  readonly simulateFailure?: boolean;
  readonly nowMs?: number;
}

export async function loadOrCreateGuestProfile(
  db: PlayCircleDatabase,
  nowMs: number = Date.now(),
): Promise<StorageResult<GuestProfile>> {
  try {
    const existing = await db.profiles.orderBy('updatedAt').reverse().first();
    if (existing) {
      const parsed = GuestProfileSchema.safeParse(existing);
      if (parsed.success) {
        return { ok: true, value: parsed.data };
      }
      const fallback = createDefaultGuestProfile(nowMs);
      await db.profiles.put(fallback);
      return {
        ok: true,
        value: fallback,
        warning: 'Stored guest profile was invalid and has been reset locally.',
      };
    }

    const fresh = createDefaultGuestProfile(nowMs);
    await db.profiles.put(fresh);
    return { ok: true, value: fresh };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Unknown storage error';
    return {
      ok: false,
      error: new StorageOperationError(
        'UNAVAILABLE',
        `Local profile storage is unavailable: ${detail}`,
      ),
    };
  }
}

export async function saveGuestProfile(
  db: PlayCircleDatabase,
  profile: GuestProfile,
  options: WriteOptions = {},
): Promise<StorageResult<GuestProfile>> {
  const nowMs = options.nowMs ?? Date.now();
  const parsed = GuestProfileSchema.safeParse({ ...profile, updatedAt: nowMs });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid guest profile.';
    return {
      ok: false,
      error: new StorageOperationError('VALIDATION_FAILED', firstIssue, profile.updatedAt),
    };
  }

  try {
    if (options.simulateFailure) {
      throw new Error('Simulated storage write failure.');
    }
    await db.profiles.put(parsed.data);
    return { ok: true, value: parsed.data };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Storage write failed.';
    return {
      ok: false,
      error: new StorageOperationError(
        'QUOTA_OR_WRITE_FAILED',
        `Could not save settings to this device (${detail}). Your previous saved settings remain intact.`,
        profile.updatedAt,
      ),
    };
  }
}

export async function loadTestSave(
  db: PlayCircleDatabase,
  matchId: string = V01_TEST_SAVE_MATCH_ID,
): Promise<StorageResult<ValidatedTestSaveRecord | null>> {
  try {
    const raw = await db.saves.get(matchId);
    if (!raw) {
      return { ok: true, value: null };
    }

    const fullParsed = TestSaveRecordSchema.safeParse(raw);
    if (fullParsed.success) {
      return { ok: true, value: fullParsed.data };
    }

    const candidate = raw as {
      matchId?: unknown;
      ownerGuestId?: unknown;
      gameId?: unknown;
      localPlayerIds?: unknown;
      schemaVersion?: unknown;
      rulesVersion?: unknown;
      updatedAt?: unknown;
      previous?: unknown;
    };

    const previousParsed = TestSaveSnapshotSchema.safeParse(candidate.previous);
    if (previousParsed.success) {
      const recovered = TestSaveRecordSchema.safeParse({
        matchId: candidate.matchId,
        ownerGuestId: candidate.ownerGuestId,
        gameId: candidate.gameId,
        localPlayerIds: candidate.localPlayerIds,
        schemaVersion: candidate.schemaVersion,
        rulesVersion: candidate.rulesVersion,
        updatedAt: previousParsed.data.savedAt,
        current: previousParsed.data,
        previous: null,
      });

      if (recovered.success) {
        return {
          ok: true,
          value: recovered.data,
          recoveredFromPrevious: true,
          warning: 'Latest save revision was corrupt. Recovered the previous valid snapshot.',
        };
      }
    }

    return {
      ok: false,
      error: new StorageOperationError(
        'CORRUPT_SAVE',
        'Local test save is unreadable and has no valid previous snapshot.',
      ),
    };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Unknown read error';
    return {
      ok: false,
      error: new StorageOperationError(
        'UNAVAILABLE',
        `Could not read local test save: ${detail}`,
      ),
    };
  }
}

export async function writeTestSave(
  db: PlayCircleDatabase,
  ownerGuestId: string,
  payload: TestSavePayload,
  options: WriteOptions & {
    readonly matchId?: string;
    readonly selectedMode?: GameModeId;
  } = {},
): Promise<StorageResult<ValidatedTestSaveRecord>> {
  const nowMs = options.nowMs ?? Date.now();
  const matchId = options.matchId ?? V01_TEST_SAVE_MATCH_ID;
  const validatedPayload = TestSavePayloadSchema.safeParse(payload);

  if (!validatedPayload.success) {
    return {
      ok: false,
      error: new StorageOperationError('VALIDATION_FAILED', 'Invalid test save payload.'),
    };
  }

  let lastSavedAt: number | null = null;

  try {
    const existingRaw = await db.saves.get(matchId);
    const existingParsed = existingRaw ? TestSaveRecordSchema.safeParse(existingRaw) : null;
    if (existingParsed?.success) {
      lastSavedAt = existingParsed.data.current.savedAt;
    }

    if (options.simulateFailure) {
      throw new Error('Simulated quota exceeded or write failure.');
    }

    const nextRecord = await db.transaction('rw', db.saves, async () => {
      const currentInTx = await db.saves.get(matchId);
      const parsedInTx = currentInTx ? TestSaveRecordSchema.safeParse(currentInTx) : null;
      const previousSnapshot = parsedInTx?.success ? parsedInTx.data.current : null;
      const nextRevision = previousSnapshot ? previousSnapshot.revision + 1 : 1;

      const candidate: ValidatedTestSaveRecord = {
        matchId,
        ownerGuestId,
        gameId: options.selectedMode ?? validatedPayload.data.selectedMode,
        localPlayerIds: [ownerGuestId],
        schemaVersion: DEFAULT_SCHEMA_VERSION,
        rulesVersion: DEFAULT_RULES_VERSION,
        updatedAt: nowMs,
        current: {
          revision: nextRevision,
          savedAt: nowMs,
          state: validatedPayload.data,
        },
        previous: previousSnapshot,
      };

      const verified = TestSaveRecordSchema.parse(candidate);
      await db.saves.put(verified);
      return verified;
    });

    return { ok: true, value: nextRecord };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Write failed.';
    return {
      ok: false,
      error: new StorageOperationError(
        'QUOTA_OR_WRITE_FAILED',
        `Save failed (${detail}). The last committed save has been kept.`,
        lastSavedAt,
      ),
    };
  }
}

export async function clearTestSave(
  db: PlayCircleDatabase,
  matchId: string = V01_TEST_SAVE_MATCH_ID,
): Promise<StorageResult<null>> {
  try {
    await db.saves.delete(matchId);
    return { ok: true, value: null };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Delete failed.';
    return {
      ok: false,
      error: new StorageOperationError('UNAVAILABLE', `Could not clear test save: ${detail}`),
    };
  }
}

export async function clearAllLocalData(db: PlayCircleDatabase): Promise<StorageResult<null>> {
  try {
    await db.transaction('rw', [db.profiles, db.saves, db.results, db.promptHistory], async () => {
      await db.profiles.clear();
      await db.saves.clear();
      await db.results.clear();
      await db.promptHistory.clear();
    });
    return { ok: true, value: null };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Clear failed.';
    return {
      ok: false,
      error: new StorageOperationError('UNAVAILABLE', `Could not clear local data: ${detail}`),
    };
  }
}
