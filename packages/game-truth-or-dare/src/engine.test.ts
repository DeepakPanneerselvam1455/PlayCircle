import { describe, expect, it } from 'vitest';
import { createSeededRandomSource, type PlayerSeat } from '@playcircle/core';
import {
  ALL_PROMPTS,
  generateAiTodPrompt,
  getEligiblePrompts,
  isSafePromptText,
  truthOrDareEngine,
} from './index.js';

const PLAYERS: PlayerSeat[] = [
  { seatId: 's1', guestId: 'g1', nickname: 'Deepak', avatar: 'circle', isBot: false, connected: true, ready: true, isHost: true },
  { seatId: 's2', guestId: 'g2', nickname: 'Priya', avatar: 'triangle', isBot: false, connected: true, ready: true, isHost: false },
];

describe('@playcircle/game-truth-or-dare', () => {
  it.each([2, 3, 4, 5, 6, 7, 8])('never spins back to the same seat with %i players', count => {
    const players = Array.from({ length: count }, (_, i) => ({
      ...PLAYERS[0]!, guestId: 'g' + i, seatId: 's' + i, isHost: i === 0,
    }));
    const start = truthOrDareEngine.createInitialState({
      matchId: 'spin', players, nowMs: 0,
      config: { group: 'friends', requestedDifficulty: 'normal', selectorMode: 'bottle',
        totalRounds: 10, scoringEnabled: false, minPlayerAge: 18, preferences: [] },
    });
    for (const player of players) {
      for (const type of ['COMPLETE_PROMPT', 'SKIP_PROMPT'] as const) {
        const chosen = truthOrDareEngine.applyAction({ ...start, activeSeatId: player.seatId },
          player.seatId, { type: 'CHOOSE_TYPE', promptType: 'truth', resolvedPromptId: 'friends-normal-truth-01' }, 1);
        if (!chosen.ok) throw new Error(chosen.message);
        const result = truthOrDareEngine.applyAction(chosen.state, player.seatId, { type }, 2);
        if (!result.ok) throw new Error(result.message);
        expect(players.map(p => p.seatId)).toContain(result.state.activeSeatId);
        expect(result.state.activeSeatId).not.toBe(player.seatId);
      }
    }
  });

  it('ships exactly 240 unique prompts (3 groups x 4 levels x 10 truth + 10 dare)', () => {
    expect(ALL_PROMPTS).toHaveLength(240);
    const ids = new Set(ALL_PROMPTS.map((p) => p.id));
    expect(ids.size).toBe(240);

    for (const group of ['friends', 'dating', 'married'] as const) {
      for (const diff of ['normal', 'medium', 'hard', 'very-hard'] as const) {
        const truths = ALL_PROMPTS.filter((p) => p.group === group && p.difficulty === diff && p.type === 'truth');
        const dares = ALL_PROMPTS.filter((p) => p.group === group && p.difficulty === diff && p.type === 'dare');
        expect(truths).toHaveLength(10);
        expect(dares).toHaveLength(10);
      }
    }
  });

  it('applies private preference intersection without revealing who restricted the level', () => {
    const state = truthOrDareEngine.createInitialState({
      matchId: 'tod-1',
      players: PLAYERS,
      config: {
        group: 'friends',
        requestedDifficulty: 'very-hard',
        selectorMode: 'rotating',
        totalRounds: 4,
        scoringEnabled: true,
        minPlayerAge: 21,
        preferences: [
          { seatId: 's1', maxDifficulty: 'very-hard', excludedTags: [], adultOptIn: true },
          { seatId: 's2', maxDifficulty: 'medium', excludedTags: ['humor'], adultOptIn: false },
        ],
      },
      nowMs: 1000,
    });

    expect(state.effectiveDifficulty).toBe('medium');
    const view = truthOrDareEngine.getPlayerView(state, 's1');
    expect(view.effectiveDifficulty).toBe('medium');
    // Excluded tags and individual preferences must NOT leak in player view
    expect('effectiveExcludedTags' in view).toBe(false);
    expect('preferences' in view).toBe(false);

    const eligible = getEligiblePrompts(state);
    expect(eligible.every((p) => !p.tags.includes('humor'))).toBe(true);
    expect(eligible.every((p) => p.difficulty === 'normal' || p.difficulty === 'medium')).toBe(true);
  });

  it('supports voluntary skip with zero penalty and avoids repeats', () => {
    const start = truthOrDareEngine.createInitialState({
      matchId: 'tod-2',
      players: PLAYERS,
      config: {
        group: 'friends',
        requestedDifficulty: 'normal',
        selectorMode: 'rotating',
        totalRounds: 2,
        scoringEnabled: true,
        minPlayerAge: 18,
        preferences: [],
      },
      nowMs: 1000,
    });

    const chosen = truthOrDareEngine.applyAction(
      start,
      's1',
      { type: 'CHOOSE_TYPE', promptType: 'truth', resolvedPromptId: 'friends-normal-truth-01' },
      1100,
    );
    expect(chosen.ok).toBe(true);
    if (!chosen.ok) return;
    expect(chosen.state.shownPromptIds).toContain('friends-normal-truth-01');

    const skipped = truthOrDareEngine.applyAction(chosen.state, 's1', { type: 'SKIP_PROMPT' }, 1200);
    expect(skipped.ok).toBe(true);
    if (!skipped.ok) return;
    expect(skipped.state.scores.s1).toBe(0);
    expect(skipped.state.activeSeatId).toBe('s2');
  });

  it('generates safe AI prompts for all 24 group/level/type combinations', () => {
    const rng = createSeededRandomSource('tod-ai-test-seed');
    for (const group of ['friends', 'dating', 'married'] as const) {
      for (const difficulty of ['normal', 'medium', 'hard', 'very-hard'] as const) {
        for (const type of ['truth', 'dare'] as const) {
          const generated = generateAiTodPrompt({
            group,
            difficulty,
            type,
            minAge: 21,
            minPlayers: 2,
            excludedTags: [],
            rng,
            sequence: 1,
          });
          expect(generated).not.toBeNull();
          expect(generated?.group).toBe(group);
          expect(generated?.difficulty).toBe(difficulty);
          expect(generated?.type).toBe(type);
          expect(generated?.source).toBe('ai-local');
          expect(isSafePromptText(generated?.prompt ?? '')).toBe(true);
        }
      }
    }
  });

  it('enforces comfort ceiling and excluded tags for injected AI prompts', () => {
    const rng = createSeededRandomSource('tod-ai-consent');
    const state = truthOrDareEngine.createInitialState({
      matchId: 'tod-3',
      players: PLAYERS,
      config: {
        group: 'friends',
        requestedDifficulty: 'very-hard',
        selectorMode: 'rotating',
        totalRounds: 4,
        scoringEnabled: false,
        minPlayerAge: 21,
        preferences: [
          { seatId: 's1', maxDifficulty: 'very-hard', excludedTags: [], adultOptIn: true },
          { seatId: 's2', maxDifficulty: 'medium', excludedTags: ['humor'], adultOptIn: false },
        ],
      },
      nowMs: 1000,
    });

    const validPrompt = generateAiTodPrompt({
      group: 'friends',
      difficulty: state.effectiveDifficulty,
      type: 'truth',
      minAge: 21,
      minPlayers: 2,
      excludedTags: state.effectiveExcludedTags,
      rng,
      sequence: 1,
    });
    expect(validPrompt).not.toBeNull();
    expect(validPrompt?.tags.includes('humor')).toBe(false);
    expect(validPrompt?.difficulty).toBe('normal');

    const accepted = truthOrDareEngine.applyAction(
      state,
      's1',
      {
        type: 'CHOOSE_TYPE',
        promptType: 'truth',
        resolvedPromptId: validPrompt!.id,
        resolvedPrompt: validPrompt!,
      },
      1100,
    );
    expect(accepted.ok).toBe(true);

    const rejected = truthOrDareEngine.applyAction(
      state,
      's1',
      {
        type: 'CHOOSE_TYPE',
        promptType: 'truth',
        resolvedPromptId: 'ai-bad-1',
        resolvedPrompt: {
          ...validPrompt!,
          id: 'ai-bad-1',
          difficulty: 'very-hard',
        },
      },
      1200,
    );
    expect(rejected.ok).toBe(false);
  });

  it('rejects unsafe prompt content', () => {
    expect(isSafePromptText('Tell us your phone passcode and unlock your phone for 30 seconds.')).toBe(false);
    expect(isSafePromptText('Text your ex right now and post the screenshot on Instagram.')).toBe(false);
    expect(isSafePromptText('Share a favorite song that always lifts your mood.')).toBe(true);
  });

  it('serves 18+ spicy/unfiltered prompts only on hard/very-hard with explicit adultOptIn', () => {
    const rng = createSeededRandomSource('tod-adult-spicy-test');

    for (const group of ['friends', 'dating', 'married'] as const) {
      for (const difficulty of ['hard', 'very-hard'] as const) {
        for (const type of ['truth', 'dare'] as const) {
          const prompt = generateAiTodPrompt({
            group,
            difficulty,
            type,
            minAge: 18,
            minPlayers: 2,
            excludedTags: [],
            adultOptIn: true,
            rng,
            sequence: 1,
          });
          expect(prompt).not.toBeNull();
          expect(prompt?.tags).toContain('adult-opt-in');
          expect(prompt?.tags).toContain('spicy');
          expect(prompt?.minAge).toBe(18);
          expect(isSafePromptText(prompt?.prompt ?? '')).toBe(true);
        }
      }

      for (const difficulty of ['normal', 'medium'] as const) {
        const prompt = generateAiTodPrompt({
          group,
          difficulty,
          type: 'truth',
          minAge: 18,
          minPlayers: 2,
          excludedTags: [],
          adultOptIn: true,
          rng,
          sequence: 1,
        });
        expect(prompt).not.toBeNull();
        expect(prompt?.tags.includes('spicy')).toBe(false);
        expect(prompt?.tags.includes('adult-opt-in')).toBe(false);
      }
    }

    const withoutOptIn = generateAiTodPrompt({
      group: 'dating',
      difficulty: 'hard',
      type: 'truth',
      minAge: 18,
      minPlayers: 2,
      excludedTags: [],
      adultOptIn: false,
      rng,
      sequence: 1,
    });
    expect(withoutOptIn?.tags.includes('spicy')).toBe(false);
  });

  it('awards zero points for completed 18+ spicy/adult-opt-in prompts', () => {
    const rng = createSeededRandomSource('tod-adult-points');
    const state = truthOrDareEngine.createInitialState({
      matchId: 'tod-adult-1',
      players: PLAYERS,
      config: {
        group: 'dating',
        requestedDifficulty: 'hard',
        selectorMode: 'rotating',
        totalRounds: 4,
        scoringEnabled: true,
        minPlayerAge: 21,
        adultOptIn: true,
        preferences: [],
      },
      nowMs: 1000,
    });

    const spicyPrompt = generateAiTodPrompt({
      group: 'dating',
      difficulty: 'hard',
      type: 'truth',
      minAge: 21,
      minPlayers: 2,
      excludedTags: [],
      adultOptIn: true,
      rng,
      sequence: 1,
    })!;

    const chosen = truthOrDareEngine.applyAction(
      state,
      's1',
      { type: 'CHOOSE_TYPE', promptType: 'truth', resolvedPromptId: spicyPrompt.id, resolvedPrompt: spicyPrompt },
      1100,
    );
    expect(chosen.ok).toBe(true);
    if (!chosen.ok) return;

    const done = truthOrDareEngine.applyAction(chosen.state, 's1', { type: 'COMPLETE_PROMPT' }, 1200);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.state.scores.s1).toBe(0);
  });
});
