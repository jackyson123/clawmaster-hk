import type { Lang } from "./gameConfig";
import type { ViewPreset } from "./modeTypes";
import type { PlushieDef } from "./plushies";

export interface Strings {
  brand: string;
  brandLatin: string;
  tagline: string;
  mode: string;
  tokens: string;
  score: string;
  time: string;
  pity: string;
  pityReady: string;
  pityHint: string;
  won: string;
  left: string;
  best: string;
  start: string;
  startHint: string;
  drop: string;
  dropKey: string;
  view: string;
  viewFront: string;
  viewSide: string;
  viewIso: string;
  shop: string;
  collection: string;
  lock: string;
  rarityCommon: string;
  rarityRare: string;
  raritySecret: string;
  weight: string;
  grip: string;
  points: string;
  buy: string;
  owned: string;
  chargesLeft: string;
  notEnough: string;
  close: string;
  boosts: string;
  howTo: string;
  howToMove: string;
  howToDrop: string;
  howToView: string;
  howToAlign: string;
  classicRefill: string;
  soundOn: string;
  soundOff: string;
  theme: string;
  langLabel: string;
  win: string;
  slip: string;
  miss: string;
  pityTriggered: string;
  targetReady: string;
  noTarget: string;
  go: string;
  again: string;
  back: string;
  turntable: string;
  collectionEmpty: string;
  newRecord: string;
  timeUp: string;
  scoreLine: string;
  tokensUsed: string;
  cleared: string;
  dailyBest: string;
  todaySeed: string;
  reset: string;
  resetConfirm: string;
  summary: string;
  grabs: string;
  accuracy: string;
  prizeLog: string;
  noPrize: string;
  viewHint: string;
  tapToDrop: string;
  pointsShort: string;
  bought: string;
  credits: string;
  selected: string;
  backToModes: string;
  collectionProgress: string;
  secretFound: string;
  secretHint: string;
  boostExpired: string;
  playingAs: string;
  chooseMode: string;
  classicFree: string;
  attackDouble: string;
  dailyShared: string;
  combo: string;
}

export const STRINGS: Record<Lang, Strings> = {
  zh: {
    brand: "香港夾公仔大師",
    brandLatin: "CLAWMASTER HK",
    tagline: "夾走全港最正嘅公仔",
    mode: "模式",
    tokens: "代幣",
    score: "分數",
    time: "時間",
    pity: "保夾",
    pityReady: "保夾已滿",
    pityHint: "連續失手會儲滿保夾，下一次一定夾得起。",
    won: "已夾中",
    left: "剩返",
    best: "最佳",
    start: "開始遊戲",
    startHint: "投入代幣，開始新一局",
    drop: "落爪",
    dropKey: "空白鍵",
    view: "視角",
    viewFront: "正面",
    viewSide: "側面",
    viewIso: "斜角",
    shop: "機台道具店",
    collection: "戰利品陳列櫃",
    lock: "未解鎖",
    rarityCommon: "普通",
    rarityRare: "稀有",
    raritySecret: "隱藏",
    weight: "重量",
    grip: "抓力",
    points: "積分",
    buy: "兌換",
    owned: "已有",
    chargesLeft: "剩 {n} 次",
    notEnough: "積分不足",
    close: "關閉",
    boosts: "道具",
    howTo: "玩法",
    howToMove: "方向鍵 / WASD 移動龍門架",
    howToDrop: "空白鍵或大掣落爪",
    howToView: "V 鍵切換視角",
    howToAlign: "切去側面視角，前後左右都要對準",
    classicRefill: "代幣用完，自動補充",
    soundOn: "音效開",
    soundOff: "靜音",
    theme: "主題",
    langLabel: "語言",
    win: "夾中啦！",
    slip: "甩咗！",
    miss: "差少少，再試",
    pityTriggered: "保夾發動！",
    targetReady: "對準咗，落爪！",
    noTarget: "爪底未有公仔",
    go: "開始",
    again: "再玩一次",
    back: "返回",
    turntable: "3D 檢視",
    collectionEmpty: "陳列櫃仲係空嘅，落場夾返幾隻啦。",
    newRecord: "新紀錄！",
    timeUp: "時間到！",
    scoreLine: "本局分數 {score}",
    tokensUsed: "用咗 {n} 個代幣",
    cleared: "清台成功！",
    dailyBest: "今日最佳：{n} 個代幣",
    todaySeed: "今日種子",
    reset: "重設進度",
    resetConfirm: "撳多次確定重設",
    summary: "本局成績",
    grabs: "落爪",
    accuracy: "命中率",
    prizeLog: "戰利品",
    noPrize: "今局未夾到公仔",
    viewHint: "拖動可旋轉",
    tapToDrop: "撳落爪掣開始",
    pointsShort: "唔夠積分，夾多幾隻先",
    bought: "已兌換",
    credits: "HONG KONG ARCADE · 2026",
    selected: "已選",
    backToModes: "揀模式",
    collectionProgress: "收藏進度",
    secretFound: "你搵到隱藏版！",
    secretHint: "黃金菠蘿包會喺特定種子出現",
    boostExpired: "道具用完",
    playingAs: "玩家",
    chooseMode: "揀一個模式",
    classicFree: "代幣自動補充",
    attackDouble: "分數雙倍",
    dailyShared: "全球同一擺位",
    combo: "連中",
  },
  en: {
    brand: "ClawMaster HK",
    brandLatin: "香港夾公仔大師",
    tagline: "Grab Hong Kong's cutest prizes",
    mode: "Mode",
    tokens: "Tokens",
    score: "Score",
    time: "Time",
    pity: "Pity",
    pityReady: "Pity ready",
    pityHint: "Missed grabs fill the pity gauge — the next grab is guaranteed.",
    won: "Won",
    left: "Left",
    best: "Best",
    start: "Start game",
    startHint: "Insert a token to play",
    drop: "DROP",
    dropKey: "Space",
    view: "View",
    viewFront: "Front",
    viewSide: "Side",
    viewIso: "Iso",
    shop: "Power-up shop",
    collection: "Trophy shelf",
    lock: "Locked",
    rarityCommon: "Common",
    rarityRare: "Rare",
    raritySecret: "Secret",
    weight: "Weight",
    grip: "Grip",
    points: "Points",
    buy: "Redeem",
    owned: "Owned",
    chargesLeft: "{n} left",
    notEnough: "Not enough points",
    close: "Close",
    boosts: "Boosts",
    howTo: "How to play",
    howToMove: "Arrow keys / WASD to move the gantry",
    howToDrop: "Space or the big button to drop",
    howToView: "V cycles the camera",
    howToAlign: "Switch to Side view: depth alignment is everything",
    classicRefill: "Tokens refill automatically",
    soundOn: "Sound on",
    soundOff: "Muted",
    theme: "Theme",
    langLabel: "Language",
    win: "Got it!",
    slip: "It slipped!",
    miss: "So close — try again",
    pityTriggered: "Pity grip!",
    targetReady: "Lined up — drop!",
    noTarget: "Nothing under the claw",
    go: "Go",
    again: "Play again",
    back: "Back",
    turntable: "3D view",
    collectionEmpty: "Your shelf is empty. Go win something.",
    newRecord: "New record!",
    timeUp: "Time's up!",
    scoreLine: "Score {score}",
    tokensUsed: "{n} tokens used",
    cleared: "Machine cleared!",
    dailyBest: "Today's best: {n} tokens",
    todaySeed: "Today's seed",
    reset: "Reset progress",
    resetConfirm: "Tap again to confirm",
    summary: "Run summary",
    grabs: "Drops",
    accuracy: "Hit rate",
    prizeLog: "Prizes",
    noPrize: "No prizes this run",
    viewHint: "Drag to rotate",
    tapToDrop: "Press DROP to start",
    pointsShort: "Not enough points — win a few more prizes",
    bought: "Redeemed",
    credits: "HONG KONG ARCADE · 2026",
    selected: "Selected",
    backToModes: "Modes",
    collectionProgress: "Collection",
    secretFound: "You found the secret prize!",
    secretHint: "The Golden Pineapple Bun appears on special seeds",
    boostExpired: "Power-up used up",
    playingAs: "Player",
    chooseMode: "Pick a mode",
    classicFree: "Free token refills",
    attackDouble: "Double points",
    dailyShared: "Same layout worldwide",
    combo: "Combo",
  },
};

export function t(lang: Lang, key: keyof Strings): string {
  return STRINGS[lang][key];
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));
}

export function plushieName(def: PlushieDef, lang: Lang): string {
  return lang === "zh" ? def.nameZh : def.nameEn;
}

export function rarityLabel(rarity: PlushieDef["rarity"], lang: Lang): string {
  if (rarity === "secret") return lang === "zh" ? STRINGS.zh.raritySecret : STRINGS.en.raritySecret;
  if (rarity === "rare") return lang === "zh" ? STRINGS.zh.rarityRare : STRINGS.en.rarityRare;
  return lang === "zh" ? STRINGS.zh.rarityCommon : STRINGS.en.rarityCommon;
}

export function viewLabel(view: ViewPreset, lang: Lang): string {
  if (view === "side") return lang === "zh" ? STRINGS.zh.viewSide : STRINGS.en.viewSide;
  if (view === "iso") return lang === "zh" ? STRINGS.zh.viewIso : STRINGS.en.viewIso;
  return lang === "zh" ? STRINGS.zh.viewFront : STRINGS.en.viewFront;
}

export function modeName(id: "classic" | "attack" | "daily", lang: Lang): string {
  const names = {
    classic: ["經典練習", "Classic"],
    attack: ["90 秒清台挑戰", "Time Attack"],
    daily: ["每日種子挑戰", "Daily Seed"],
  } as const;
  return lang === "zh" ? names[id][0] : names[id][1];
}

export function modeDesc(id: "classic" | "attack" | "daily", lang: Lang): string {
  const desc = {
    classic: ["無壓力慢慢夾，代幣用完會自動補充。", "Relaxed play. Tokens refill automatically."],
    attack: ["90 秒內夾到最多公仔，分數雙倍。", "Clear as many prizes as you can in 90 seconds. Double points."],
    daily: ["每日同一個擺位，比較用最少代幣清台。", "Same layout for everyone each day. Clear it in the fewest tokens."],
  } as const;
  return lang === "zh" ? desc[id][0] : desc[id][1];
}
