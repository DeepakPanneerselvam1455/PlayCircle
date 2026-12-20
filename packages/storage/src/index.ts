import Dexie, { type Table } from 'dexie';
import type { GameSaveRecord, GuestProfile } from '@playcircle/core';
import type {
  ValidatedPromptHistoryRecord,
  ValidatedResultRecord,
} from '@playcircle/protocol';

export const PLAYCIRCLE_DB_NAME = 'playcircle-v1';
export const PLAYCIRCLE_DB_SCHEMA_VERSION = 1;

export class PlayCircleDatabase extends Dexie {
  profiles!: Table<GuestProfile, string>;
  saves!: Table<GameSaveRecord, string>;
  results!: Table<ValidatedResultRecord, string>;
  promptHistory!: Table<ValidatedPromptHistoryRecord, [string, string, string]>;

  constructor(name: string = PLAYCIRCLE_DB_NAME) {
    super(name);

    this.version(PLAYCIRCLE_DB_SCHEMA_VERSION).stores({
      profiles: 'guestId, updatedAt',
      saves: 'matchId, ownerGuestId, updatedAt',
      results: 'matchId, guestId, finishedAt',
      promptHistory: '[guestId+packId+promptId], shownAt',
    });
  }
}

export * from './save-service.js';
