/**
 * The twelve Hong Kong themed plushies that live inside the machine.
 * Weight is in grams and is a real gameplay stat: heavy plushies slip more.
 * Radius is in scene units (1 unit ≈ 1 cm), used for alignment and layout.
 */

export type Rarity = "common" | "rare" | "secret";

export interface PlushieDef {
  id: string;
  nameZh: string;
  nameEn: string;
  rarity: Rarity;
  /** grams — heavier prizes need a stronger grip */
  weight: number;
  /** cm — footprint radius used for alignment tolerance */
  radius: number;
  /** cm — tallest point, used for stacking and camera framing */
  height: number;
  points: number;
  /** synth "clink" pitch multiplier for the win sound */
  pitch: number;
  palette: {
    main: string;
    accent: string;
    detail: string;
  };
  /** small glyph used in the 2D collection list */
  glyph: string;
}

export const PLUSHIES: PlushieDef[] = [
  {
    id: "pineapple-bun",
    nameZh: "菠蘿包",
    nameEn: "Pineapple Bun",
    rarity: "common",
    weight: 210,
    radius: 18.5,
    height: 19.5,
    points: 10,
    pitch: 1.0,
    palette: { main: "#f0b45f", accent: "#ffd88f", detail: "#b9742c" },
    glyph: "🍞",
  },
  {
    id: "egg-tart",
    nameZh: "酥皮蛋撻",
    nameEn: "Egg Tart",
    rarity: "common",
    weight: 200,
    radius: 17.5,
    height: 15,
    points: 10,
    pitch: 1.06,
    palette: { main: "#e9b46b", accent: "#ffd24d", detail: "#a95f27" },
    glyph: "🥚",
  },
  {
    id: "milk-tea",
    nameZh: "絲襪奶茶",
    nameEn: "HK Milk Tea",
    rarity: "common",
    weight: 235,
    radius: 15,
    height: 24.5,
    points: 12,
    pitch: 1.12,
    palette: { main: "#c98d55", accent: "#f6e3c8", detail: "#5c3520" },
    glyph: "🧋",
  },
  {
    id: "tram",
    nameZh: "叮叮電車",
    nameEn: "Ding Ding Tram",
    rarity: "rare",
    weight: 330,
    radius: 20.5,
    height: 23,
    points: 30,
    pitch: 0.92,
    palette: { main: "#1f8f5f", accent: "#f4f1e4", detail: "#d8382f" },
    glyph: "🚋",
  },
  {
    id: "minibus",
    nameZh: "紅 Van 小巴",
    nameEn: "Red Minibus",
    rarity: "rare",
    weight: 345,
    radius: 21.5,
    height: 22,
    points: 30,
    pitch: 0.88,
    palette: { main: "#e0303b", accent: "#ffe9c7", detail: "#2a2a33" },
    glyph: "🚐",
  },
  {
    id: "lucky-cat",
    nameZh: "招財貓",
    nameEn: "Lucky Cat",
    rarity: "rare",
    weight: 300,
    radius: 17,
    height: 28,
    points: 28,
    pitch: 1.18,
    palette: { main: "#fdf6e8", accent: "#e8b64c", detail: "#d1553f" },
    glyph: "🐱",
  },
  {
    id: "fishballs",
    nameZh: "咖喱魚蛋串",
    nameEn: "Curry Fishballs",
    rarity: "common",
    weight: 190,
    radius: 14.5,
    height: 29,
    points: 12,
    pitch: 1.24,
    palette: { main: "#e8a53c", accent: "#f7d08a", detail: "#8d4b16" },
    glyph: "🍡",
  },
  {
    id: "siu-mai",
    nameZh: "蟹籽燒賣",
    nameEn: "Siu Mai",
    rarity: "common",
    weight: 205,
    radius: 16,
    height: 16,
    points: 12,
    pitch: 1.1,
    palette: { main: "#f3d98a", accent: "#f2793f", detail: "#c2452a" },
    glyph: "🥟",
  },
  {
    id: "junk-boat",
    nameZh: "維港帆船",
    nameEn: "Harbour Junk",
    rarity: "rare",
    weight: 310,
    radius: 22,
    height: 30,
    points: 32,
    pitch: 0.95,
    palette: { main: "#8a3b2c", accent: "#c8342c", detail: "#f4e2c0" },
    glyph: "⛵",
  },
  {
    id: "neon-bear",
    nameZh: "霓虹招牌熊",
    nameEn: "Neon Sign Bear",
    rarity: "rare",
    weight: 290,
    radius: 18.5,
    height: 26.5,
    points: 30,
    pitch: 1.3,
    palette: { main: "#7a5bd6", accent: "#ff5fb2", detail: "#41e9ff" },
    glyph: "🧸",
  },
  {
    id: "dim-sum",
    nameZh: "點心蒸籠",
    nameEn: "Dim Sum Steamer",
    rarity: "rare",
    weight: 320,
    radius: 19.5,
    height: 18.5,
    points: 26,
    pitch: 1.04,
    palette: { main: "#d9b478", accent: "#f6e6c4", detail: "#8f5f2a" },
    glyph: "🥟",
  },
  {
    id: "golden-bun",
    nameZh: "黃金菠蘿包",
    nameEn: "Golden Pineapple Bun",
    rarity: "secret",
    weight: 420,
    radius: 18.5,
    height: 21,
    points: 120,
    pitch: 1.6,
    palette: { main: "#f6c445", accent: "#fff3b0", detail: "#a9751a" },
    glyph: "👑",
  },
];

export const PLUSHIE_BY_ID: Record<string, PlushieDef> = Object.fromEntries(
  PLUSHIES.map((p) => [p.id, p]),
);

export const RARITY_ORDER: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  secret: 2,
};

export function getPlushie(id: string): PlushieDef {
  const found = PLUSHIE_BY_ID[id];
  if (!found) throw new Error(`Unknown plushie: ${id}`);
  return found;
}
