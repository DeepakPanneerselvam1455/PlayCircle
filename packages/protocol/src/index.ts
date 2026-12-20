import { z } from 'zod';

export const AvatarIdSchema = z.enum(['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star']);

export const ThemeModeSchema = z.enum(['dark', 'light']);

export const LocaleCodeSchema = z.enum(['en']);

export const GameModeIdSchema = z.enum([
  'snakes-and-ladders',
  'ludo',
  'cards-classic',
  'cards-extreme',
  'truth-or-dare',
  'chess',
]);

export const NicknameSchema = z
  .string()
  .trim()
  .min(1, 'Nickname cannot be empty.')
  .max(24, 'Nickname must be 24 characters or fewer.')
  .refine(
    (val) => Array.from(val).every((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    }),
    'Nickname contains invalid characters.',
  );

export const GuestProfileSchema = z.object({
  guestId: z.string().min(1).max(64),
  nickname: NicknameSchema,
  avatar: AvatarIdSchema,
  locale: LocaleCodeSchema,
  theme: ThemeModeSchema,
  reducedMotion: z.boolean(),
  musicEnabled: z.boolean(),
  effectsEnabled: z.boolean(),
  vibrationEnabled: z.boolean(),
  updatedAt: z.number().int().nonnegative(),
});

export const TestSavePayloadSchema = z.object({
  kind: z.literal('v01-shell-check'),
  note: z.string().max(120),
  selectedMode: GameModeIdSchema,
  counter: z.number().int().nonnegative(),
});

export function createSaveSnapshotSchema<T extends z.ZodTypeAny>(stateSchema: T) {
  return z.object({
    revision: z.number().int().nonnegative(),
    state: stateSchema,
    savedAt: z.number().int().nonnegative(),
  });
}

export const TestSaveSnapshotSchema = createSaveSnapshotSchema(TestSavePayloadSchema);

export const TestSaveRecordSchema = z.object({
  matchId: z.string().min(1).max(64),
  ownerGuestId: z.string().min(1).max(64),
  gameId: GameModeIdSchema,
  localPlayerIds: z.array(z.string().min(1).max(64)).min(1),
  schemaVersion: z.number().int().positive(),
  rulesVersion: z.number().int().positive(),
  updatedAt: z.number().int().nonnegative(),
  current: TestSaveSnapshotSchema,
  previous: TestSaveSnapshotSchema.nullable(),
});

export const ResultRecordSchema = z.object({
  matchId: z.string().min(1).max(64),
  guestId: z.string().min(1).max(64),
  gameId: GameModeIdSchema,
  durationMs: z.number().int().nonnegative(),
  placements: z.array(
    z.object({
      guestId: z.string().min(1).max(64),
      place: z.number().int().positive(),
    }),
  ),
  finishedAt: z.number().int().nonnegative(),
});

export const PromptHistoryRecordSchema = z.object({
  guestId: z.string().min(1).max(64),
  packId: z.string().min(1).max(64),
  promptId: z.string().min(1).max(64),
  shownAt: z.number().int().nonnegative(),
});

export type ValidatedGuestProfile = z.infer<typeof GuestProfileSchema>;
export type ValidatedTestSavePayload = z.infer<typeof TestSavePayloadSchema>;
export type ValidatedTestSaveRecord = z.infer<typeof TestSaveRecordSchema>;
export type ValidatedResultRecord = z.infer<typeof ResultRecordSchema>;
export type ValidatedPromptHistoryRecord = z.infer<typeof PromptHistoryRecordSchema>;

export function parseGuestProfile(input: unknown): ValidatedGuestProfile {
  return GuestProfileSchema.parse(input);
}

export * from './events.js';

export function safeParseTestSaveRecord(input: unknown) {
  return TestSaveRecordSchema.safeParse(input);
}
