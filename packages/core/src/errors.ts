export type PlayCircleErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_PAYLOAD'
  | 'TOO_LARGE'
  | 'JOIN_DENIED'
  | 'ROOM_LOCKED'
  | 'ROOM_FULL'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_GONE'
  | 'CAPACITY'
  | 'RATE_LIMITED'
  | 'APPROVAL_PENDING'
  | 'ACCESS_DENIED'
  | 'FORBIDDEN'
  | 'SEAT_ACTIVE'
  | 'SESSION_EXPIRED'
  | 'VERSION_MISMATCH'
  | 'MAINTENANCE'
  | 'NOT_READY'
  | 'WRONG_TURN'
  | 'NOT_YOUR_TURN'
  | 'ILLEGAL_ACTION'
  | 'INVALID_ACTION'
  | 'STALE_STATE'
  | 'SYNC_REQUIRED'
  | 'ACTION_CONFLICT'
  | 'DEADLINE_PASSED'
  | 'MATCH_FINISHED'
  | 'DISCONNECTED'
  | 'SERVER_BUSY'
  | 'SAVE_FAILED'
  | 'STORAGE_FULL'
  | 'STORAGE_UNAVAILABLE'
  | 'SAVE_INVALID'
  | 'CORRUPT_SAVE'
  | 'VALIDATION_FAILED'
  | 'OFFLINE_INCOMPLETE'
  | 'OFFLINE_NOT_READY'
  | 'LAN_UNREACHABLE';

export interface ErrorDescriptor {
  readonly code: PlayCircleErrorCode;
  readonly message: string;
  readonly recovery: string;
  readonly retryable: boolean;
}

export const ERROR_CATALOGUE: Record<PlayCircleErrorCode, ErrorDescriptor> = {
  INVALID_INPUT: {
    code: 'INVALID_INPUT',
    message: 'One or more fields are invalid.',
    recovery: 'Correct the highlighted value and try again.',
    retryable: false,
  },
  INVALID_PAYLOAD: {
    code: 'INVALID_PAYLOAD',
    message: 'The request payload could not be accepted.',
    recovery: 'Refresh the view and submit a valid action.',
    retryable: false,
  },
  TOO_LARGE: {
    code: 'TOO_LARGE',
    message: 'The message exceeded the 16 KiB limit.',
    recovery: 'Shorten the message and try again.',
    retryable: false,
  },
  JOIN_DENIED: {
    code: 'JOIN_DENIED',
    message: 'Could not join this room. Check the room code and optional PIN.',
    recovery: 'Verify the invitation details with the host.',
    retryable: false,
  },
  ROOM_LOCKED: {
    code: 'ROOM_LOCKED',
    message: 'This room is currently locked by the host.',
    recovery: 'Ask the host to unlock the room or join another room.',
    retryable: false,
  },
  ROOM_FULL: {
    code: 'ROOM_FULL',
    message: 'This room has reached its player capacity.',
    recovery: 'Create a new room or play offline on one device.',
    retryable: false,
  },
  ROOM_NOT_FOUND: {
    code: 'ROOM_NOT_FOUND',
    message: 'No active room matched that code.',
    recovery: 'Double-check the 6-character code or create a new room.',
    retryable: false,
  },
  ROOM_GONE: {
    code: 'ROOM_GONE',
    message: 'This room expired or was lost after a server restart.',
    recovery: 'Online rooms are volatile in memory. Create a new lobby to play again.',
    retryable: false,
  },
  CAPACITY: {
    code: 'CAPACITY',
    message: 'The server is temporarily at capacity.',
    recovery: 'Wait briefly and retry, or play offline / over LAN.',
    retryable: true,
  },
  RATE_LIMITED: {
    code: 'RATE_LIMITED',
    message: 'Too many requests in a short time.',
    recovery: 'Wait for the cooldown before trying again.',
    retryable: true,
  },
  APPROVAL_PENDING: {
    code: 'APPROVAL_PENDING',
    message: 'Waiting for the room host to approve your entry.',
    recovery: 'Wait for approval or cancel your join request.',
    retryable: false,
  },
  ACCESS_DENIED: {
    code: 'ACCESS_DENIED',
    message: 'You do not have permission for this action.',
    recovery: 'Only the authorized seat or host can perform this.',
    retryable: false,
  },
  FORBIDDEN: {
    code: 'FORBIDDEN',
    message: 'Action forbidden for your current role or seat.',
    recovery: 'Return to the lobby or ask the host for assistance.',
    retryable: false,
  },
  SEAT_ACTIVE: {
    code: 'SEAT_ACTIVE',
    message: 'This seat is already controlled by another tab or device.',
    recovery: 'Confirm takeover to move control to this tab and revoke the previous one.',
    retryable: false,
  },
  SESSION_EXPIRED: {
    code: 'SESSION_EXPIRED',
    message: 'Your room session credential has expired.',
    recovery: 'Return to the lobby and rejoin with a fresh session.',
    retryable: false,
  },
  VERSION_MISMATCH: {
    code: 'VERSION_MISMATCH',
    message: 'Your app version does not match the server protocol.',
    recovery: 'Finish any offline game, then reload to update the app.',
    retryable: false,
  },
  MAINTENANCE: {
    code: 'MAINTENANCE',
    message: 'Online rooms are paused for maintenance.',
    recovery: 'Play offline on one device or over local Wi-Fi.',
    retryable: true,
  },
  NOT_READY: {
    code: 'NOT_READY',
    message: 'All players must be ready before starting.',
    recovery: 'Check which seats are still waiting.',
    retryable: false,
  },
  WRONG_TURN: {
    code: 'WRONG_TURN',
    message: 'It is not your turn right now.',
    recovery: 'Wait for the active player to complete their move.',
    retryable: false,
  },
  NOT_YOUR_TURN: {
    code: 'NOT_YOUR_TURN',
    message: 'It is another player’s turn.',
    recovery: 'Wait until your turn indicator lights up.',
    retryable: false,
  },
  ILLEGAL_ACTION: {
    code: 'ILLEGAL_ACTION',
    message: 'That move is not legal in the current state.',
    recovery: 'Choose one of the highlighted legal actions.',
    retryable: false,
  },
  INVALID_ACTION: {
    code: 'INVALID_ACTION',
    message: 'That action cannot be applied right now.',
    recovery: 'Refresh the match state and choose a legal action.',
    retryable: false,
  },
  STALE_STATE: {
    code: 'STALE_STATE',
    message: 'Your view was behind the latest match revision.',
    recovery: 'Synced to the latest state. Review and retry if still legal.',
    retryable: true,
  },
  SYNC_REQUIRED: {
    code: 'SYNC_REQUIRED',
    message: 'Your client is too far behind to replay that retry safely.',
    recovery: 'Requesting a fresh permitted state snapshot.',
    retryable: true,
  },
  ACTION_CONFLICT: {
    code: 'ACTION_CONFLICT',
    message: 'That sequence number was already used for a different action.',
    recovery: 'Sync the current state before submitting a new move.',
    retryable: false,
  },
  DEADLINE_PASSED: {
    code: 'DEADLINE_PASSED',
    message: 'The turn deadline already expired.',
    recovery: 'Wait for the authoritative state update.',
    retryable: false,
  },
  MATCH_FINISHED: {
    code: 'MATCH_FINISHED',
    message: 'This match has already ended.',
    recovery: 'View results, request a rematch, or return to the lobby.',
    retryable: false,
  },
  DISCONNECTED: {
    code: 'DISCONNECTED',
    message: 'Connection lost. Keeping the last confirmed view read-only.',
    recovery: 'Check your connection and select Rejoin.',
    retryable: true,
  },
  SERVER_BUSY: {
    code: 'SERVER_BUSY',
    message: 'The server is busy processing room updates.',
    recovery: 'Retrying shortly with the same request ID.',
    retryable: true,
  },
  SAVE_FAILED: {
    code: 'SAVE_FAILED',
    message: 'Could not save progress to this device.',
    recovery: 'Your last committed save is preserved. Retry or continue unsaved.',
    retryable: true,
  },
  STORAGE_FULL: {
    code: 'STORAGE_FULL',
    message: 'Browser storage is full.',
    recovery: 'Clear old local history, then retry saving.',
    retryable: false,
  },
  STORAGE_UNAVAILABLE: {
    code: 'STORAGE_UNAVAILABLE',
    message: 'Local browser storage is unavailable.',
    recovery: 'You can continue playing unsaved in this session.',
    retryable: false,
  },
  SAVE_INVALID: {
    code: 'SAVE_INVALID',
    message: 'The latest saved snapshot failed validation.',
    recovery: 'Restore the previous valid revision if available.',
    retryable: false,
  },
  CORRUPT_SAVE: {
    code: 'CORRUPT_SAVE',
    message: 'Local save data could not be recovered.',
    recovery: 'Start a fresh match; unreadable data will not be overwritten silently.',
    retryable: false,
  },
  VALIDATION_FAILED: {
    code: 'VALIDATION_FAILED',
    message: 'Input did not pass schema validation.',
    recovery: 'Review your inputs and try again.',
    retryable: false,
  },
  OFFLINE_INCOMPLETE: {
    code: 'OFFLINE_INCOMPLETE',
    message: 'Required offline files are missing from the cache.',
    recovery: 'Connect to the internet and refresh to finish caching.',
    retryable: true,
  },
  OFFLINE_NOT_READY: {
    code: 'OFFLINE_NOT_READY',
    message: 'Offline mode is not verified yet.',
    recovery: 'Wait for the Offline Ready indicator before going offline.',
    retryable: true,
  },
  LAN_UNREACHABLE: {
    code: 'LAN_UNREACHABLE',
    message: 'Could not reach the laptop LAN host.',
    recovery: 'Confirm both devices share the same Wi-Fi/hotspot without client isolation.',
    retryable: true,
  },
};

export class PlayCircleError extends Error {
  readonly code: PlayCircleErrorCode;
  readonly retryable: boolean;
  readonly recovery: string;
  readonly currentVersion?: number;

  constructor(
    code: PlayCircleErrorCode,
    overrideMessage?: string,
    currentVersion?: number,
  ) {
    const desc = ERROR_CATALOGUE[code];
    super(overrideMessage ?? desc.message);
    this.name = 'PlayCircleError';
    this.code = code;
    this.retryable = desc.retryable;
    this.recovery = desc.recovery;
    if (currentVersion !== undefined) {
      this.currentVersion = currentVersion;
    }
  }
}
