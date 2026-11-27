import type { BoostState, Lang, ThemeId } from "./gameConfig";
import { EMPTY_BOOSTS } from "./gameConfig";

const KEY = "clawmaster-hk:save:v1";

export interface DailyRecord {
  dateKey: string;
  bestTokens: number | null;
  cleared: boolean;
}

export interface SaveState {
  version: 1;
  points: number;
  /** plushie id → how many times won */
  collection: Record<string, number>;
  bestAttack: number;
  daily: DailyRecord;
  aggregates: { grabs: number; wins: number; prizes: number };
  settings: { theme: ThemeId; lang: Lang; muted: boolean };
  boosts: BoostState;
}

export function defaultSave(): SaveState {
  return {
    version: 1,
    points: 0,
    collection: {},
    bestAttack: 0,
    daily: { dateKey: "", bestTokens: null, cleared: false },
    aggregates: { grabs: 0, wins: 0, prizes: 0 },
    settings: { theme: "neon", lang: "zh", muted: false },
    boosts: { ...EMPTY_BOOSTS },
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readSave(): SaveState {
  if (!isBrowser()) return defaultSave();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      collection: { ...base.collection, ...(parsed.collection ?? {}) },
      aggregates: { ...base.aggregates, ...(parsed.aggregates ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      boosts: { ...base.boosts, ...(parsed.boosts ?? {}) },
      daily: { ...base.daily, ...(parsed.daily ?? {}) },
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(save: SaveState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage full or blocked — gameplay carries on in memory */
  }
}

export function clearSave(): SaveState {
  if (!isBrowser()) return defaultSave();
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return defaultSave();
}

export function addPrize(save: SaveState, id: string, points: number): SaveState {
  return {
    ...save,
    points: save.points + points,
    collection: { ...save.collection, [id]: (save.collection[id] ?? 0) + 1 },
    aggregates: {
      grabs: save.aggregates.grabs,
      wins: save.aggregates.wins + 1,
      prizes: save.aggregates.prizes + 1,
    },
  };
}

export function purchaseBoost(save: SaveState, key: keyof BoostState, cost: number, charges: number): SaveState | null {
  if (save.points < cost) return null;
  return {
    ...save,
    points: save.points - cost,
    boosts: { ...save.boosts, [key]: save.boosts[key] + charges },
  };
}

export function collectionCount(save: SaveState): number {
  return Object.values(save.collection).filter((n) => n > 0).length;
}

export function totalPrizes(save: SaveState): number {
  return Object.values(save.collection).reduce((sum, n) => sum + n, 0);
}
