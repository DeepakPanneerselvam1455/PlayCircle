import { describe, expect, it } from 'vitest';
import {
  AVATAR_DEFINITIONS,
  GAME_MODES,
  createDefaultGuestProfile,
  createGuestId,
  getAvatarDefinition,
  getGameModeMeta,
} from './index.js';

describe('@playcircle/core', () => {
  it('exposes six distinct colour-independent avatars', () => {
    expect(AVATAR_DEFINITIONS).toHaveLength(6);
    const symbols = new Set(AVATAR_DEFINITIONS.map((avatar) => avatar.symbol));
    expect(symbols.size).toBe(6);
    expect(getAvatarDefinition('diamond').label).toBe('Kite');
  });

  it('falls back to Ring avatar when given an unknown avatar id', () => {
    const fallback = getAvatarDefinition('unknown' as never);
    expect(fallback.id).toBe('circle');
    expect(fallback.label).toBe('Ring');
  });

  it('exposes the six playable game modes with accurate verified seat limits', () => {
    expect(GAME_MODES).toHaveLength(6);
    expect(GAME_MODES.every((mode) => mode.availability === 'available')).toBe(true);
    expect(getGameModeMeta('snakes-and-ladders')?.minPlayers).toBe(2);
    expect(getGameModeMeta('snakes-and-ladders')?.maxPlayers).toBe(4);
    expect(getGameModeMeta('chess')?.minPlayers).toBe(2);
    expect(getGameModeMeta('chess')?.maxPlayers).toBe(2);
    expect(getGameModeMeta('truth-or-dare')?.supportsComputers).toBe(false);
    expect(getGameModeMeta('non-existent' as never)).toBeUndefined();
  });

  it('creates valid unique guest IDs and default guest profile with dark theme', () => {
    const id1 = createGuestId(1_700_000_000_000);
    const id2 = createGuestId(1_700_000_000_000);
    expect(id1).toMatch(/^guest-/);
    expect(id1).not.toBe(id2);

    const profile = createDefaultGuestProfile(1_700_000_000_000);
    expect(profile.guestId).toMatch(/^guest-/);
    expect(profile.nickname).toBe('Guest');
    expect(profile.theme).toBe('dark');
    expect(profile.updatedAt).toBe(1_700_000_000_000);
  });
});
