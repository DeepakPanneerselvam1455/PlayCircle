import type { RandomSource } from '@playcircle/core';
import {
  generateAiTodPrompt,
  isPromptAllowedForState,
  isSafePromptText,
  sanitizeGeneratedPromptText,
  type TodDifficulty,
  type TodGroup,
  type TodPrompt,
  type TodPromptType,
  type TodState,
} from '@playcircle/game-truth-or-dare';

const AI_TIMEOUT_MS = 4000;

const GROUP_LABEL: Readonly<Record<TodGroup, string>> = {
  friends: 'friends',
  dating: 'dating partners',
  married: 'married couples',
};

const DIFFICULTY_GUIDANCE: Readonly<Record<TodDifficulty, string>> = {
  normal: 'light, playful memories and simple safe performances',
  medium: 'mild embarrassment, warm affection, humor, or personal preferences',
  hard: 'thoughtful regrets, fears, boundaries, and deeper honest conversations',
  'very-hard': 'vulnerable emotional questions within agreed limits, respectful and safe',
};

function buildPromptInstruction(params: {
  group: TodGroup;
  difficulty: TodDifficulty;
  type: TodPromptType;
  playerCount: number;
  excludedTags: readonly string[];
  adultOptIn: boolean;
}): string {
  const avoidLine =
    params.excludedTags.length > 0
      ? `Avoid these topics/tags: ${params.excludedTags.join(', ')}.`
      : 'No extra topic exclusions.';
  const useAdultTone =
    params.adultOptIn && (params.difficulty === 'hard' || params.difficulty === 'very-hard');
  const toneLine = useAdultTone
    ? 'Tone: Adults-only 18+ opt-in — make it bolder, spicier, flirtier, and deeply unfiltered while remaining tasteful, consensual, and non-graphic.'
    : 'Tone: Keep it respectful and aligned with the selected comfort level.';
  return [
    `Generate exactly ONE original, engaging ${params.type.toUpperCase()} prompt for a Truth or Dare game.`,
    `Group: ${GROUP_LABEL[params.group]} (${params.playerCount} players).`,
    `Comfort level: ${params.difficulty} (${DIFFICULTY_GUIDANCE[params.difficulty]}).`,
    toneLine,
    avoidLine,
    'Strict safety rules: no passwords/device secrets, no messaging outsiders, no unsafe physical acts, no forced contact, no graphic pornography, no hate or harassment, plain text only, 1 sentence under 220 characters.',
    'Do not include quotes, prefixes, or explanations. Return JSON only: {"prompt":"..."}',
  ].join('\n');
}

function defaultTagsFor(
  difficulty: TodDifficulty,
  type: TodPromptType,
  adultOptIn: boolean,
): string[] {
  if (adultOptIn && (difficulty === 'hard' || difficulty === 'very-hard')) {
    return difficulty === 'very-hard'
      ? ['adult-opt-in', 'spicy', 'vulnerability']
      : ['adult-opt-in', 'spicy', type === 'dare' ? 'performance' : 'deep'];
  }
  if (difficulty === 'very-hard') return ['deep', 'vulnerability', 'adult-opt-in'];
  if (difficulty === 'hard') return ['deep', 'personal'];
  if (difficulty === 'medium') return type === 'dare' ? ['humor', 'performance'] : ['personal', 'humor'];
  return type === 'dare' ? ['fun', 'performance'] : ['fun', 'memories'];
}

function defaultMinAgeFor(group: TodGroup, difficulty: TodDifficulty): number {
  if (group === 'married' || difficulty === 'hard' || difficulty === 'very-hard') return 18;
  if (group === 'dating' || difficulty === 'medium') return 16;
  return 13;
}

function extractJsonPrompt(rawText: string): string | null {
  const trimmed = rawText.trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  const candidate = match ? match[0] : trimmed;
  try {
    const parsed: unknown = JSON.parse(candidate);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'prompt' in parsed &&
      typeof (parsed as { prompt: unknown }).prompt === 'string'
    ) {
      const cleaned = sanitizeGeneratedPromptText((parsed as { prompt: string }).prompt);
      if (cleaned.length >= 16 && cleaned.length <= 260) return cleaned;
    }
  } catch {
    // Fall back to treating short plain text as prompt if model omitted JSON wrapper.
  }
  const plain = sanitizeGeneratedPromptText(trimmed);
  return isSafePromptText(plain) ? plain : null;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function tryOllama(instruction: string): Promise<string | null> {
  const baseUrl = (process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434').replace(/\/$/, '');
  const model = process.env.TOD_AI_MODEL ?? 'llama3.2:3b';
  const res = await fetchWithTimeout(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt: instruction, stream: false, format: 'json' }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { response?: unknown };
  return typeof data.response === 'string' ? extractJsonPrompt(data.response) : null;
}

async function tryGemini(instruction: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.TOD_AI_MODEL ?? 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: instruction }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 120,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return typeof text === 'string' ? extractJsonPrompt(text) : null;
}

/**
 * Resolves an AI-generated Truth or Dare prompt on the server.
 * - Uses an optional ₹0/free live AI provider when explicitly configured via env:
 *   `TOD_AI_PROVIDER=ollama` (with optional `OLLAMA_URL`, `TOD_AI_MODEL`)
 *   `TOD_AI_PROVIDER=gemini` (with `GEMINI_API_KEY`, optional `TOD_AI_MODEL`)
 * - Sends NO player names, session secrets, answers, or preference attributions.
 * - Automatically falls back to the pure built-in generator on missing config,
 *   timeout, error, or unsafe output so rooms never stall.
 */
export async function resolveTodPromptForServer(
  state: TodState,
  promptType: TodPromptType,
  rng: RandomSource,
): Promise<TodPrompt | null> {
  const provider = (process.env.TOD_AI_PROVIDER ?? '').trim().toLowerCase();
  const adultOptIn = state.config.adultOptIn === true && state.config.minPlayerAge >= 18;

  if (provider === 'ollama' || provider === 'gemini') {
    const instruction = buildPromptInstruction({
      group: state.config.group,
      difficulty: state.effectiveDifficulty,
      type: promptType,
      playerCount: state.players.length,
      excludedTags: state.effectiveExcludedTags,
      adultOptIn,
    });
    try {
      const liveText =
        provider === 'ollama' ? await tryOllama(instruction) : await tryGemini(instruction);
      if (liveText && isSafePromptText(liveText)) {
        const nonce = rng.nextInt(1000, 999999);
        const livePrompt: TodPrompt = {
          id: `ai-live-${state.config.group}-${state.effectiveDifficulty}-${promptType}-${state.version}-${nonce}`,
          group: state.config.group,
          difficulty: state.effectiveDifficulty,
          type: promptType,
          prompt: liveText,
          minAge: defaultMinAgeFor(state.config.group, state.effectiveDifficulty),
          minPlayers: 2,
          ...(promptType === 'dare' ? { durationSec: 45 } : {}),
          tags: defaultTagsFor(state.effectiveDifficulty, promptType, adultOptIn),
          language: 'en',
          source: 'ai-live',
        };
        if (isPromptAllowedForState(state, livePrompt, promptType)) {
          return livePrompt;
        }
      }
    } catch {
      // Silently fall back to the built-in generator so gameplay stays smooth.
    }
  }

  return generateAiTodPrompt({
    group: state.config.group,
    difficulty: state.effectiveDifficulty,
    type: promptType,
    minAge: state.config.minPlayerAge,
    minPlayers: state.players.length,
    excludedTags: state.effectiveExcludedTags,
    avoidTexts: state.currentPrompt ? [state.currentPrompt.prompt] : [],
    adultOptIn,
    rng,
    sequence: state.version,
  });
}
