import { describe, expect, it } from 'vitest';
import {
  GuestProfileSchema,
  NicknameSchema,
  PromptHistoryRecordSchema,
  ResultRecordSchema,
  TestSaveRecordSchema,
  parseGuestProfile,
  safeParseTestSaveRecord,
} from './index.js';

describe('@playcircle/protocol', () => {
  it('trims and validates nicknames and rejects control characters', () => {
    expect(NicknameSchema.parse('  Deepak  ')).toBe('Deepak');
    expect(NicknameSchema.safeParse('').success).toBe(false);
    expect(NicknameSchema.safeParse('a'.repeat(25)).success).toBe(false);
    expect(NicknameSchema.safeParse('Bad\u0000Name').success).toBe(false);
    expect(NicknameSchema.safeParse('Bad\u007fName').success).toBe(false);
  });

  it('validates a complete guest profile', () => {
    const parsed = parseGuestProfile({
      guestId: 'guest-1',
      nickname: 'Priya',
      avatar: 'triangle',
      locale: 'en',
      theme: 'light',
      reducedMotion: true,
      musicEnabled: false,
      effectsEnabled: true,
      vibrationEnabled: false,
      updatedAt: 100,
    });
    expect(parsed.avatar).toBe('triangle');
    expect(GuestProfileSchema.safeParse({ ...parsed, updatedAt: -1 }).success).toBe(false);
  });

  it('validates test save records and rejects malformed payloads via safeParse', () => {
    const valid = {
      matchId: 'v01-shell-test-save',
      ownerGuestId: 'guest-1',
      gameId: 'snakes-and-ladders',
      localPlayerIds: ['guest-1'],
      schemaVersion: 1,
      rulesVersion: 1,
      updatedAt: 500,
      current: {
        revision: 1,
        savedAt: 500,
        state: {
          kind: 'v01-shell-check',
          note: 'First test save',
          selectedMode: 'snakes-and-ladders',
          counter: 1,
        },
      },
      previous: null,
    };
    expect(TestSaveRecordSchema.safeParse(valid).success).toBe(true);
    expect(safeParseTestSaveRecord(valid).success).toBe(true);
    expect(safeParseTestSaveRecord({ ...valid, schemaVersion: 0 }).success).toBe(false);
  });

  it('validates result and promptHistory records', () => {
    expect(
      ResultRecordSchema.safeParse({
        matchId: 'm-1',
        guestId: 'guest-1',
        gameId: 'snakes-and-ladders',
        durationMs: 120000,
        placements: [{ guestId: 'guest-1', place: 1 }],
        finishedAt: 1000,
      }).success,
    ).toBe(true);

    expect(
      PromptHistoryRecordSchema.safeParse({
        guestId: 'guest-1',
        packId: 'friends-normal',
        promptId: 'p-1',
        shownAt: 1000,
      }).success,
    ).toBe(true);
  });
});
