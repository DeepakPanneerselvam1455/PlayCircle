import { z } from 'zod';

export const ErrorCodeSchema = z.enum([
  'INVALID_INPUT',
  'INVALID_PAYLOAD',
  'TOO_LARGE',
  'JOIN_DENIED',
  'ROOM_LOCKED',
  'ROOM_FULL',
  'ROOM_NOT_FOUND',
  'ROOM_GONE',
  'CAPACITY',
  'RATE_LIMITED',
  'APPROVAL_PENDING',
  'ACCESS_DENIED',
  'FORBIDDEN',
  'SEAT_ACTIVE',
  'SESSION_EXPIRED',
  'VERSION_MISMATCH',
  'MAINTENANCE',
  'NOT_READY',
  'WRONG_TURN',
  'NOT_YOUR_TURN',
  'ILLEGAL_ACTION',
  'INVALID_ACTION',
  'STALE_STATE',
  'SYNC_REQUIRED',
  'ACTION_CONFLICT',
  'DEADLINE_PASSED',
  'MATCH_FINISHED',
  'DISCONNECTED',
  'SERVER_BUSY',
  'SAVE_FAILED',
  'STORAGE_FULL',
  'STORAGE_UNAVAILABLE',
  'SAVE_INVALID',
  'CORRUPT_SAVE',
  'VALIDATION_FAILED',
  'OFFLINE_INCOMPLETE',
  'OFFLINE_NOT_READY',
  'LAN_UNREACHABLE',
]);

export const OpaqueIdSchema = z.string().min(1).max(128);
export const RoomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/, 'Room code must be 6 valid characters.');

export const RoomPinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, 'PIN must be 4–6 digits.');

export const RequestEnvelopeSchema = z.object({
  requestId: OpaqueIdSchema,
  protocolVersion: z.string().min(1).max(32),
});

export const AckFailureSchema = z.object({
  requestId: OpaqueIdSchema,
  ok: z.literal(false),
  code: ErrorCodeSchema,
  message: z.string().max(300),
  retryable: z.boolean(),
  currentVersion: z.number().int().nonnegative().optional(),
  retryAfterMs: z.number().int().nonnegative().optional(),
});

export function createAckSuccessSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    requestId: OpaqueIdSchema,
    ok: z.literal(true),
    data: dataSchema,
  });
}

export const RoomSettingsInputSchema = z
  .object({
    maxPlayers: z.number().int().min(2).max(8),
    requireApproval: z.boolean(),
    lockOnStart: z.boolean(),
    pin: RoomPinSchema.optional(),
    preset: z.string().max(64).optional(),
    options: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])).optional(),
  })
  .strict();

export const RoomCreateRequestSchema = RequestEnvelopeSchema.extend({
  gameId: z.enum([
    'snakes-and-ladders',
    'ludo',
    'cards-classic',
    'cards-extreme',
    'truth-or-dare',
    'chess',
  ]),
  nickname: z.string().trim().min(1).max(24),
  avatar: z.enum(['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star']),
  settings: RoomSettingsInputSchema,
}).strict();

export const RoomJoinRequestSchema = RequestEnvelopeSchema.extend({
  roomCode: RoomCodeSchema,
  buildId: z.string().min(1).max(64),
  nickname: z.string().trim().min(1).max(24),
  avatar: z.enum(['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star']),
  pin: RoomPinSchema.optional(),
}).strict();

export const RoomApproveRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  pendingId: OpaqueIdSchema,
  allow: z.boolean(),
}).strict();

export const RoomKickRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  targetSeatId: OpaqueIdSchema,
}).strict();

export const RoomTransferHostRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  targetSeatId: OpaqueIdSchema,
}).strict();

export const RoomSettingsUpdateRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  settings: RoomSettingsInputSchema,
}).strict();

export const RoomLockRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  locked: z.boolean(),
}).strict();

export const RoomLeaveRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
}).strict();

export const PlayerReadyRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
  ready: z.boolean(),
}).strict();

export const PlayerReconnectRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  lastSeenVersion: z.number().int().nonnegative(),
  confirmTakeover: z.boolean().default(false),
  token: z.string().min(16).max(256).optional(),
}).strict();

export const GameStartRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  expectedRoomVersion: z.number().int().nonnegative(),
}).strict();

export const GameActionRequestSchema = RequestEnvelopeSchema.extend({
  actionId: OpaqueIdSchema,
  roomId: OpaqueIdSchema,
  matchId: OpaqueIdSchema,
  expectedVersion: z.number().int().nonnegative(),
  actionSeq: z.number().int().positive(),
  type: z.string().min(1).max(64),
  payload: z.record(z.string(), z.unknown()).default({}),
}).strict();

export const GameSyncRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  matchId: OpaqueIdSchema,
  lastSeenVersion: z.number().int().nonnegative(),
}).strict();

export const GameRematchRequestSchema = RequestEnvelopeSchema.extend({
  roomId: OpaqueIdSchema,
  matchId: OpaqueIdSchema,
}).strict();

export const PublicSeatSchema = z.object({
  seatId: OpaqueIdSchema,
  nickname: z.string(),
  avatar: z.enum(['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star']),
  connected: z.boolean(),
  ready: z.boolean(),
  isHost: z.boolean(),
  isBot: z.boolean(),
  disconnectedAt: z.number().int().nonnegative().nullable(),
});

export const PendingJoinerSchema = z.object({
  pendingId: OpaqueIdSchema,
  nickname: z.string(),
  avatar: z.enum(['circle', 'triangle', 'diamond', 'square', 'hexagon', 'star']),
  requestedAt: z.number().int().nonnegative(),
});

export const RoomUpdatePayloadSchema = z.object({
  roomId: OpaqueIdSchema,
  roomCode: RoomCodeSchema,
  roomVersion: z.number().int().nonnegative(),
  gameId: z.enum([
    'snakes-and-ladders',
    'ludo',
    'cards-classic',
    'cards-extreme',
    'truth-or-dare',
    'chess',
  ]),
  phase: z.enum(['lobby', 'playing', 'paused', 'finished']),
  locked: z.boolean(),
  hostSeatId: OpaqueIdSchema.nullable(),
  seats: z.array(PublicSeatSchema),
  settings: z.object({
    maxPlayers: z.number().int(),
    requireApproval: z.boolean(),
    lockOnStart: z.boolean(),
    hasPin: z.boolean(),
    preset: z.string().optional(),
    options: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])).optional(),
  }),
  pendingJoiners: z.array(PendingJoinerSchema).optional(),
  activeMatchId: OpaqueIdSchema.nullable(),
});

export const GameStatePushSchema = z.object({
  roomId: OpaqueIdSchema,
  matchId: OpaqueIdSchema,
  version: z.number().int().nonnegative(),
  phase: z.enum(['lobby', 'playing', 'paused', 'finished']),
  activeSeatId: OpaqueIdSchema.nullable(),
  serverNow: z.number().int().nonnegative(),
  deadlineMs: z.number().int().nonnegative().nullable(),
  view: z.unknown(),
});

export const GameFinishPushSchema = z.object({
  roomId: OpaqueIdSchema,
  matchId: OpaqueIdSchema,
  finalVersion: z.number().int().nonnegative(),
  reason: z.string(),
  durationMs: z.number().int().nonnegative(),
  placements: z.array(
    z.object({
      seatId: OpaqueIdSchema,
      nickname: z.string(),
      place: z.number().int().positive(),
      score: z.number().optional(),
    }),
  ),
});

export type RoomCreateRequest = z.infer<typeof RoomCreateRequestSchema>;
export type RoomJoinRequest = z.infer<typeof RoomJoinRequestSchema>;
export type RoomApproveRequest = z.infer<typeof RoomApproveRequestSchema>;
export type RoomKickRequest = z.infer<typeof RoomKickRequestSchema>;
export type RoomTransferHostRequest = z.infer<typeof RoomTransferHostRequestSchema>;
export type RoomSettingsUpdateRequest = z.infer<typeof RoomSettingsUpdateRequestSchema>;
export type RoomLockRequest = z.infer<typeof RoomLockRequestSchema>;
export type RoomLeaveRequest = z.infer<typeof RoomLeaveRequestSchema>;
export type PlayerReadyRequest = z.infer<typeof PlayerReadyRequestSchema>;
export type PlayerReconnectRequest = z.infer<typeof PlayerReconnectRequestSchema>;
export type GameStartRequest = z.infer<typeof GameStartRequestSchema>;
export type GameActionRequest = z.infer<typeof GameActionRequestSchema>;
export type GameSyncRequest = z.infer<typeof GameSyncRequestSchema>;
export type GameRematchRequest = z.infer<typeof GameRematchRequestSchema>;
export type RoomUpdatePayload = z.infer<typeof RoomUpdatePayloadSchema>;
export type GameStatePush = z.infer<typeof GameStatePushSchema>;
export type GameFinishPush = z.infer<typeof GameFinishPushSchema>;
export type AckFailure = z.infer<typeof AckFailureSchema>;
