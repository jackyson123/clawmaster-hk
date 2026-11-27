import type { Mode } from "./modeTypes";

export type ThemeId = "neon" | "pastel";
export type Lang = "zh" | "en";

export interface ModeDef {
  id: Mode;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  /** starting tokens; null = unlimited */
  tokens: number | null;
  /** round length in seconds; null = untimed */
  duration: number | null;
  accent: string;
}

export const MODES: ModeDef[] = [
  {
    id: "classic",
    nameZh: "經典練習",
    nameEn: "Classic",
    descZh: "無壓力慢慢夾，代幣用完會自動補充。",
    descEn: "Relaxed play. Tokens refill automatically when you run out.",
    tokens: 5,
    duration: null,
    accent: "#21e6ff",
  },
  {
    id: "attack",
    nameZh: "90 秒清台挑戰",
    nameEn: "Time Attack",
    descZh: "90 秒內夾到最多公仔，分數雙倍。",
    descEn: "Clear as many prizes as you can in 90 seconds. Double points.",
    tokens: null,
    duration: 90,
    accent: "#ff2d95",
  },
  {
    id: "daily",
    nameZh: "每日種子挑戰",
    nameEn: "Daily Seed",
    descZh: "香港時間每日同一個擺位，比較用最少代幣清台。",
    descEn: "Same layout for everyone each HKT day. Clear it in the fewest tokens.",
    tokens: 12,
    duration: null,
    accent: "#b14bff",
  },
];

export const MODE_BY_ID: Record<Mode, ModeDef> = Object.fromEntries(
  MODES.map((m) => [m.id, m]),
) as Record<Mode, ModeDef>;

export const CLASSIC_REFILL_TOKENS = 3;
export const DAILY_PRIZE_COUNT = 10;
export const TOKENS_PER_GAME = 1;

/** Shop stock. Costs are in points earned from prizes. */
export interface ShopItemDef {
  id: "strongGrip" | "antiSwing" | "laser";
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  /** how many drops the boost lasts */
  charges: number;
  glyph: string;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: "strongGrip",
    nameZh: "強爪卡",
    nameEn: "Strong Grip",
    descZh: "3 次落爪，抓力大幅提升，重公仔都夾得起。",
    descEn: "3 drops with a much stronger grip — heavy prizes included.",
    cost: 40,
    charges: 3,
    glyph: "✊",
  },
  {
    id: "antiSwing",
    nameZh: "防晃穩定器",
    nameEn: "Anti-Swing",
    descZh: "3 次落爪，爪頭唔會搖，對位更準。",
    descEn: "3 drops with a steady claw — no pendulum sway.",
    cost: 30,
    charges: 3,
    glyph: "🎯",
  },
  {
    id: "laser",
    nameZh: "雷射對位線",
    nameEn: "Laser Guide",
    descZh: "3 次落爪，地面顯示落點光圈，一眼睇清有冇對準。",
    descEn: "3 drops with a floor laser ring showing exactly where the claw lands.",
    cost: 25,
    charges: 3,
    glyph: "🔻",
  },
];

export interface BoostState {
  strongGrip: number;
  antiSwing: number;
  laser: number;
}

export const EMPTY_BOOSTS: BoostState = { strongGrip: 0, antiSwing: 0, laser: 0 };

export type BoostKey = keyof BoostState;
