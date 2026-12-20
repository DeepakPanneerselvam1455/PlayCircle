import { createHash } from 'node:crypto';
import { generateOpaqueToken } from '@playcircle/core';

export const SESSION_ABSOLUTE_LIMIT_MS = 12 * 60 * 60 * 1000; // 12 hours
export const RECONNECT_GRACE_MS = 120 * 1000; // 120 seconds
export const HOST_TRANSFER_DELAY_MS = 30 * 1000; // 30 seconds
export const EMPTY_LOBBY_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes
export const DISCONNECTED_MATCH_EXPIRY_MS = 120 * 1000; // 120 seconds
export const RESULTS_IDLE_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
export const MAX_ACK_LEDGER_PER_SEAT = 64;

export interface SessionRecord {
  readonly seatId: string;
  readonly roomId: string;
  readonly secretHash: string;
  readonly controllerGeneration: number;
  readonly createdAt: number;
  readonly expiresAt: number;
  revoked: boolean;
}

export function hashCredential(rawSecret: string): string {
  return createHash('sha256').update(rawSecret).digest('hex');
}

export function createSessionSecret(): string {
  return generateOpaqueToken(32);
}

export function issueSessionRecord(params: {
  roomId: string;
  seatId: string;
  controllerGeneration: number;
  nowMs: number;
}): { rawSecret: string; record: SessionRecord } {
  const rawSecret = createSessionSecret();
  return {
    rawSecret,
    record: {
      seatId: params.seatId,
      roomId: params.roomId,
      secretHash: hashCredential(rawSecret),
      controllerGeneration: params.controllerGeneration,
      createdAt: params.nowMs,
      expiresAt: params.nowMs + SESSION_ABSOLUTE_LIMIT_MS,
      revoked: false,
    },
  };
}

export function verifySessionSecret(
  record: SessionRecord,
  rawSecret: string,
  nowMs: number,
): { ok: true } | { ok: false; reason: 'revoked' | 'expired' | 'invalid' } {
  if (record.revoked) return { ok: false, reason: 'revoked' };
  if (nowMs >= record.expiresAt) return { ok: false, reason: 'expired' };
  const candidate = hashCredential(rawSecret);
  if (candidate.length !== record.secretHash.length) {
    return { ok: false, reason: 'invalid' };
  }
  // Constant-time comparison
  let diff = 0;
  for (let i = 0; i < candidate.length; i += 1) {
    diff |= candidate.charCodeAt(i) ^ record.secretHash.charCodeAt(i);
  }
  return diff === 0 ? { ok: true } : { ok: false, reason: 'invalid' };
}

export interface AckLedgerEntry {
  readonly actionId: string;
  readonly actionSeq: number;
  readonly inputFingerprint: string;
  readonly committedVersion: number;
  readonly ackPayload: unknown;
}

export class BoundedActionLedger {
  private readonly entries = new Map<string, AckLedgerEntry>();
  private readonly bySeq = new Map<number, AckLedgerEntry>();
  private highWaterSeq = 0;
  private lastCommittedSeq = 0;
  private readonly capacity: number;

  constructor(capacity: number = MAX_ACK_LEDGER_PER_SEAT) {
    this.capacity = capacity;
  }

  getLastCommittedSeq(): number {
    return this.lastCommittedSeq;
  }

  getHighWaterSeq(): number {
    return this.highWaterSeq;
  }

  lookupBySeq(seq: number, fingerprint: string):
    | { kind: 'new' }
    | { kind: 'replay'; entry: AckLedgerEntry }
    | { kind: 'conflict' }
    | { kind: 'evicted' }
    | { kind: 'gap' } {
    const existing = this.bySeq.get(seq);
    if (existing) {
      return existing.inputFingerprint === fingerprint
        ? { kind: 'replay', entry: existing }
        : { kind: 'conflict' };
    }
    if (seq <= this.highWaterSeq) {
      return { kind: 'evicted' };
    }
    if (seq !== this.lastCommittedSeq + 1) {
      return { kind: 'gap' };
    }
    return { kind: 'new' };
  }

  record(entry: AckLedgerEntry): void {
    this.entries.set(entry.actionId, entry);
    this.bySeq.set(entry.actionSeq, entry);
    if (entry.actionSeq > this.lastCommittedSeq) {
      this.lastCommittedSeq = entry.actionSeq;
    }

    while (this.bySeq.size > this.capacity) {
      const oldestSeq = Math.min(...this.bySeq.keys());
      const oldest = this.bySeq.get(oldestSeq);
      if (oldest) {
        this.bySeq.delete(oldestSeq);
        this.entries.delete(oldest.actionId);
        if (oldestSeq > this.highWaterSeq) {
          this.highWaterSeq = oldestSeq;
        }
      }
    }
  }

  clear(): void {
    this.entries.clear();
    this.bySeq.clear();
    this.highWaterSeq = 0;
    this.lastCommittedSeq = 0;
  }
}

export function fingerprintAction(type: string, payload: unknown): string {
  return createHash('sha256')
    .update(`${type}:${JSON.stringify(payload ?? {})}`)
    .digest('hex');
}
