/**
 * Randomness utilities for PlayCircle game engines and room codes.
 * Production uses Web Crypto (`globalThis.crypto.getRandomValues`) with rejection sampling
 * to eliminate modulo bias. Unit tests may inject deterministic seeded generators.
 */
export interface RandomSource {
  /** Returns an integer in [minInclusive, maxInclusive] using unbiased sampling. */
  nextInt(minInclusive: number, maxInclusive: number): number;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function getCryptoBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Secure Web Crypto API is unavailable in this runtime.');
  }
  cryptoApi.getRandomValues(bytes);
  return bytes;
}

export function createSecureRandomSource(): RandomSource {
  return {
    nextInt(minInclusive: number, maxInclusive: number): number {
      if (!Number.isInteger(minInclusive) || !Number.isInteger(maxInclusive)) {
        throw new Error('Bounds must be integers.');
      }
      if (maxInclusive < minInclusive) {
        throw new Error('maxInclusive must be >= minInclusive.');
      }
      const range = maxInclusive - minInclusive + 1;
      if (range === 1) return minInclusive;
      if (range > 0x100000000) {
        throw new Error('Range exceeds 32-bit unsigned integer bounds.');
      }

      const maxUnbiased = Math.floor(0x100000000 / range) * range - 1;
      const buf = new Uint32Array(1);
      while (true) {
        const bytes = getCryptoBytes(4);
        buf[0] =
          ((bytes[0] ?? 0) << 24) |
          ((bytes[1] ?? 0) << 16) |
          ((bytes[2] ?? 0) << 8) |
          (bytes[3] ?? 0);
        const value = buf[0] >>> 0;
        if (value <= maxUnbiased) {
          return minInclusive + (value % range);
        }
      }
    },
  };
}

/** Deterministic PRNG (Mulberry32) strictly for automated unit tests and fixtures. */
export function createSeededRandomSource(seed: number): RandomSource {
  let state = seed >>> 0;
  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  return {
    nextInt(minInclusive: number, maxInclusive: number): number {
      const range = maxInclusive - minInclusive + 1;
      if (range <= 1) return minInclusive;
      const maxUnbiased = Math.floor(0x100000000 / range) * range - 1;
      while (true) {
        const v = nextUint32();
        if (v <= maxUnbiased) {
          return minInclusive + (v % range);
        }
      }
    },
  };
}

/** Fixed sequence RNG strictly for deterministic unit tests. */
export function createSequenceRandomSource(values: readonly number[]): RandomSource {
  let index = 0;
  return {
    nextInt(minInclusive: number, maxInclusive: number): number {
      const val = values[index];
      index += 1;
      if (val === undefined) {
        return minInclusive;
      }
      if (val < minInclusive || val > maxInclusive) {
        throw new Error(`Sequence value ${val} out of range [${minInclusive}, ${maxInclusive}].`);
      }
      return val;
    },
  };
}

/** Unbiased Fisher-Yates shuffle returning a new array without mutating input. */
export function fisherYatesShuffle<T>(items: readonly T[], rng: RandomSource): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = rng.nextInt(0, i);
    const temp = result[i];
    const swap = result[j];
    if (temp !== undefined && swap !== undefined) {
      result[i] = swap;
      result[j] = temp;
    }
  }
  return result;
}

/** Generates a 6-character unambiguous room code (excludes 0, O, 1, I). */
export function generateRoomCode(
  length: number = 6,
  rng: RandomSource = createSecureRandomSource(),
): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ROOM_CODE_ALPHABET.charAt(rng.nextInt(0, ROOM_CODE_ALPHABET.length - 1));
  }
  return out;
}

/**
 * Maps a single unsigned byte (0..255) to a fair die face (1..6).
 * Rejects bytes 252..255 so every face has exactly 42 accepted values (1/6 probability each).
 */
export function rollDieFromByte(byte: number): number | null {
  if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
    throw new Error(`Expected unsigned byte 0..255, received ${byte}.`);
  }
  if (byte >= 252) {
    return null;
  }
  return 1 + (byte % 6);
}

/** Fair independent 1–6 die roll using Web Crypto single-byte rejection sampling. */
export function rollFairDie(): number {
  while (true) {
    const [byte] = getCryptoBytes(1);
    if (byte === undefined) continue;
    const face = rollDieFromByte(byte);
    if (face !== null) {
      return face;
    }
  }
}

/** Generates a 32-byte cryptographically random hex token (64 hex chars). */
export function generateOpaqueToken(byteLength: number = 32): string {
  const bytes = getCryptoBytes(byteLength);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
