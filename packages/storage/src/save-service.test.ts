import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V01_TEST_SAVE_MATCH_ID } from '@playcircle/core';
import {
  PlayCircleDatabase,
  clearAllLocalData,
  clearTestSave,
  loadOrCreateGuestProfile,
  loadTestSave,
  saveGuestProfile,
  writeTestSave,
} from './index.js';

describe('@playcircle/storage', () => {
  let db: PlayCircleDatabase;

  beforeEach(() => {
    db = new PlayCircleDatabase(`playcircle-test-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await db.delete();
  });

  it('creates and reloads a guest profile locally', async () => {
    const created = await loadOrCreateGuestProfile(db, 1000);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const updated = await saveGuestProfile(
      db,
      { ...created.value, nickname: 'Deepak', theme: 'light' },
      { nowMs: 2000 },
    );
    expect(updated.ok).toBe(true);

    const reloaded = await loadOrCreateGuestProfile(db, 3000);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.value.nickname).toBe('Deepak');
    expect(reloaded.value.theme).toBe('light');
  });

  it('resets gracefully when a stored guest profile is invalid', async () => {
    await db.profiles.put({
      guestId: 'bad-id',
      nickname: '',
      avatar: 'circle',
      locale: 'en',
      theme: 'dark',
      reducedMotion: false,
      musicEnabled: true,
      effectsEnabled: true,
      vibrationEnabled: true,
      updatedAt: 999,
    });

    const result = await loadOrCreateGuestProfile(db, 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warning).toContain('invalid');
    expect(result.value.nickname).toBe('Guest');
  });

  it('returns VALIDATION_FAILED when saving an invalid profile or test save payload', async () => {
    const created = await loadOrCreateGuestProfile(db, 1000);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const badProfile = await saveGuestProfile(db, { ...created.value, nickname: '' });
    expect(badProfile.ok).toBe(false);
    if (!badProfile.ok) {
      expect(badProfile.error.code).toBe('VALIDATION_FAILED');
    }

    const badSave = await writeTestSave(db, 'guest-1', {
      kind: 'wrong' as never,
      note: 'bad',
      selectedMode: 'ludo',
      counter: 1,
    });
    expect(badSave.ok).toBe(false);
    if (!badSave.ok) {
      expect(badSave.error.code).toBe('VALIDATION_FAILED');
    }
  });

  it('keeps the previous saved profile when a write fails', async () => {
    const created = await loadOrCreateGuestProfile(db, 1000);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const failed = await saveGuestProfile(
      db,
      { ...created.value, nickname: 'WillFail' },
      { simulateFailure: true, nowMs: 2000 },
    );
    expect(failed.ok).toBe(false);
    if (failed.ok) return;
    expect(failed.error.code).toBe('QUOTA_OR_WRITE_FAILED');

    const reloaded = await loadOrCreateGuestProfile(db, 3000);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.value.nickname).toBe('Guest');
  });

  it('rotates current snapshot into previous on atomic test save and keeps last commit on failure', async () => {
    const first = await writeTestSave(
      db,
      'guest-1',
      {
        kind: 'v01-shell-check',
        note: 'first',
        selectedMode: 'snakes-and-ladders',
        counter: 1,
      },
      { nowMs: 1000 },
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.value.current.revision).toBe(1);
    expect(first.value.previous).toBeNull();

    const failed = await writeTestSave(
      db,
      'guest-1',
      {
        kind: 'v01-shell-check',
        note: 'should-not-commit',
        selectedMode: 'chess',
        counter: 2,
      },
      { simulateFailure: true, nowMs: 1500 },
    );
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error.code).toBe('QUOTA_OR_WRITE_FAILED');
      expect(failed.error.lastSavedAt).toBe(1000);
    }

    const second = await writeTestSave(
      db,
      'guest-1',
      {
        kind: 'v01-shell-check',
        note: 'second',
        selectedMode: 'chess',
        counter: 2,
      },
      { nowMs: 2000 },
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.current.revision).toBe(2);
    expect(second.value.previous?.revision).toBe(1);
    expect(second.value.previous?.state.note).toBe('first');
  });

  it('recovers from previous valid snapshot when latest revision is corrupt', async () => {
    const saved = await writeTestSave(
      db,
      'guest-1',
      {
        kind: 'v01-shell-check',
        note: 'good',
        selectedMode: 'ludo',
        counter: 1,
      },
      { nowMs: 1000 },
    );
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;

    await db.saves.put({
      ...saved.value,
      previous: saved.value.current,
      current: {
        revision: 99,
        savedAt: 2000,
        state: { kind: 'corrupt' } as never,
      },
    });

    const loaded = await loadTestSave(db, V01_TEST_SAVE_MATCH_ID);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.recoveredFromPrevious).toBe(true);
    expect(loaded.value?.current.state.note).toBe('good');
  });

  it('returns CORRUPT_SAVE when both current and previous snapshots are invalid', async () => {
    await db.saves.put({
      matchId: V01_TEST_SAVE_MATCH_ID,
      ownerGuestId: 'guest-1',
      gameId: 'ludo',
      localPlayerIds: ['guest-1'],
      schemaVersion: 1,
      rulesVersion: 1,
      updatedAt: 2000,
      current: { revision: 2, savedAt: 2000, state: { bad: true } as never },
      previous: { revision: 1, savedAt: 1000, state: { alsoBad: true } as never },
    });

    const loaded = await loadTestSave(db, V01_TEST_SAVE_MATCH_ID);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) {
      expect(loaded.error.code).toBe('CORRUPT_SAVE');
    }
  });

  it('returns null when no test save exists and clears saves/data cleanly', async () => {
    const empty = await loadTestSave(db);
    expect(empty.ok).toBe(true);
    if (empty.ok) expect(empty.value).toBeNull();

    await loadOrCreateGuestProfile(db, 1000);
    await writeTestSave(db, 'guest-1', {
      kind: 'v01-shell-check',
      note: 'temp',
      selectedMode: 'chess',
      counter: 1,
    });

    const clearedSave = await clearTestSave(db);
    expect(clearedSave.ok).toBe(true);
    const afterClearSave = await loadTestSave(db);
    expect(afterClearSave.ok && afterClearSave.value === null).toBe(true);

    const clearedAll = await clearAllLocalData(db);
    expect(clearedAll.ok).toBe(true);
    expect(await db.profiles.count()).toBe(0);
    expect(await db.saves.count()).toBe(0);
  });

  it('handles storage unavailability errors honestly', async () => {
    vi.spyOn(db.saves, 'get').mockRejectedValue(new Error('IndexedDB blocked'));
    const loaded = await loadTestSave(db);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) {
      expect(loaded.error.code).toBe('UNAVAILABLE');
      expect(loaded.error.message).toContain('IndexedDB blocked');
    }

    vi.spyOn(db.saves, 'delete').mockRejectedValue(new Error('Delete denied'));
    const deleted = await clearTestSave(db);
    expect(deleted.ok).toBe(false);
    if (!deleted.ok) {
      expect(deleted.error.code).toBe('UNAVAILABLE');
    }
  });
});
