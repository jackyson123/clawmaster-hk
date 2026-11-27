/**
 * Small, dependency-free deterministic RNG helpers.
 * Everything that needs randomness in gameplay (daily layout, slip rolls)
 * goes through here so tests can reproduce any outcome exactly.
 */

export type Rand = () => number;

/** Mulberry32: fast, decent quality, fully deterministic for a 32-bit seed. */
export function mulberry32(seed: number): Rand {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash for turning strings (like a date key) into a seed. */
export function hashString(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Hong Kong date key `YYYY-MM-DD`, the seed for the daily challenge. */
export function hongKongDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Seed used for the daily layout: stable for the whole HKT day. */
export function dailySeed(dateKey: string): number {
  return hashString(`clawmaster-hk::${dateKey}`);
}

export function randRange(rand: Rand, min: number, max: number): number {
  return min + rand() * (max - min);
}

export function pick<T>(rand: Rand, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length) % items.length];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
