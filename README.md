# 香港夾公仔大師 · ClawMaster HK

> 一部用 Three.js 砌出嚟嘅 3D 物理夾公仔機。十二隻香港主題公仔、三個模式、真嘅鐘擺物理同保夾系統。
>
> **▶ 即玩：[clawmaster-hk.vercel.app](https://clawmaster-hk.vercel.app)**
> A 3D physics claw machine arcade game with twelve Hong Kong themed plushies, built with Next.js 15, React 19, TypeScript, Tailwind CSS and Three.js.

![ClawMaster HK](docs/desktop.png)

`Next.js 15.5` · `React 19` · `TypeScript` · `Tailwind CSS 4` · `Three.js r171` · `Vitest` · `Playwright` · `MIT`

---

## 有咩玩 · What's inside

- **真鐘擺物理**：龍門架加速、急停，爪頭會用彈簧鐘擺方式擺動，擺住落爪會更容易甩。物理引擎係純 TypeScript（`src/lib/engine.ts`），30 個 Vitest 單元測試包住。
- **雙視角對位**：正面、側面、斜角三個鏡頭。側面視角係夾公仔嘅關鍵 —— 前後深度對唔準就一定夾唔到。
- **保夾系統（Pity Gauge）**：連續失手會儲滿保夾，儲滿之後下一次一定夾得起。
- **十二隻香港公仔**：菠蘿包、酥皮蛋撻、絲襪奶茶、叮叮電車、紅 Van 小巴、招財貓、咖喱魚蛋串、蟹籽燒賣、維港帆船、霓虹招牌熊、點心蒸籠，仲有隱藏版黃金菠蘿包。
- **三個模式**：經典練習（代幣自動補充）、90 秒清台挑戰（分數雙倍）、每日種子挑戰（香港時間每日同一個擺位，比較用最少代幣清台）。
- **戰利品陳列櫃**：收藏存在 localStorage，任何一隻都可以開 3D 轉盤慢慢睇。
- **機台道具店**：用夾到嘅積分換強爪卡、防晃穩定器、雷射對位線。
- **兩個主題**：旺角霓虹夜店（紫／粉／青）同 日間糖果精品店（奶油／薄荷）。
- **中英雙語**、**手機虛擬 D-pad**、**Web Audio 合成音效**（無任何音效檔案）。

| 公仔 | Rarity | 重量 | 分數 |
| --- | --- | --- | --- |
| 菠蘿包 Pineapple Bun | 普通 | 210 g | 10 |
| 酥皮蛋撻 Egg Tart | 普通 | 200 g | 10 |
| 絲襪奶茶 HK Milk Tea | 普通 | 235 g | 12 |
| 咖喱魚蛋串 Curry Fishballs | 普通 | 190 g | 12 |
| 蟹籽燒賣 Siu Mai | 普通 | 205 g | 12 |
| 叮叮電車 Ding Ding Tram | 稀有 | 330 g | 30 |
| 紅 Van 小巴 Red Minibus | 稀有 | 345 g | 30 |
| 招財貓 Lucky Cat | 稀有 | 300 g | 28 |
| 維港帆船 Harbour Junk | 稀有 | 310 g | 32 |
| 霓虹招牌熊 Neon Sign Bear | 稀有 | 290 g | 30 |
| 點心蒸籠 Dim Sum Steamer | 稀有 | 320 g | 26 |
| 黃金菠蘿包 Golden Pineapple Bun | 隱藏 | 420 g | 120 |

---

## 玩法 · How to play

1. 揀模式，撳「開始遊戲」投入代幣。
2. 用方向鍵／WASD（或手機 D-pad）移動龍門架。
3. 撳 `空白鍵` 或大掣落爪 —— 爪頭會下降、合爪、升起、移到獎品口放低。
4. 用 **側面視角** 對準前後深度：正面睇左右，側面睇前後，兩邊都中先算對準。
5. HUD 會顯示爪底公仔同「抓力」。抓力越高越唔會甩；重公仔、爪頭擺動都會扣分。
6. 連續失手會儲保夾，儲滿下一次必中。

| 操作 | 桌面 | 手機 |
| --- | --- | --- |
| 移動 | 方向鍵 / WASD | 虛擬 D-pad |
| 落爪 | `Space` | 「落爪」大掣 |
| 切換視角 | `V` | 正面／側面／斜角 |
| 音效 | 右上角 🔊 | 右上角 🔊 |

---

## 物理同機率 · The physics

`src/lib/engine.ts` 係一個無 DOM、無 Three.js 嘅純函數引擎：

- **龍門架**：加速度上限 + 速度上限，放手之後有少量滑行。
- **鐘擺**：`θ'' = -(g/L)·sinθ - c·θ' - (a/L)·cosθ`，用 1/120 秒子步長積分，所以掉幀都唔會爆。
- **對位**：`alignment = |爪尖 - 公仔重心| / (半徑 × 1.15)`，大過 1 就掂唔到。
- **抓力**：`contact = 1 - 0.78·alignment`、重量懲罰、道具加成。
- **甩手機率**：`clamp((0.74 - grip) × 1.05 + 0.6·|擺動|, 0, 0.92)`。
- **保夾**：每次失手 +0.2～0.5，儲滿 1.0 之後下一次強制抓力 ≥ 0.95。
- **每日種子**：`dailySeed(YYYY-MM-DD in Asia/Hong_Kong)` → mulberry32，同一天全機同一個擺位。

所有隨機都用可注入嘅 RNG，所以測試可以釘死每一個分支。

---

## 開發 · Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the build
```

### 測試 · Tests

```bash
npm test           # Vitest: 物理、對位、抓力、保夾、獎品口、擺位、每日種子
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run build      # Next.js production build
npm audit          # 0 vulnerabilities
npx playwright test  # 三個 viewport 嘅 end-to-end 測試（需要先 build）
```

端到端測試覆蓋 1440×900（桌面）、980×1400（平板／Honor Chrome 桌面模式）、390×844（手機）：
WebGL 有冇起、有冇 console error、落爪流程、鏡頭切換、買道具、陳列櫃、語言同主題切換、
UI 唔會重疊、唔會爆版。Headless Chromium 用 SwiftShader 軟件 WebGL，所以測試只驗狀態，唔會假設 60fps。

---

## 專案結構 · Structure

```
src/
  app/                  Next.js App Router（單頁）
  components/           HUD、道具店、陳列櫃、手機控制、overlay
  game/ClawGame.ts      遊戲狀態機：瞄準 → 落爪 → 合爪 → 升起 → 送獎 → 歸位
  lib/
    engine.ts           純物理／抓力／保夾／擺位（有單元測試）
    plushies.ts         12 隻公仔嘅資料（重量、半徑、稀有度、分數）
    scene/              Three.js：機身、爪、12 隻公仔、場景控制
    storage.ts          localStorage 存檔
    audio.ts            Web Audio 合成音效
    i18n.ts             繁體中文／English
tests/                  Vitest
e2e/                    Playwright
```

## Screenshots

| 側面對位 Side view | 日間糖果精品店 Pastel | 戰利品陳列櫃 Trophy shelf |
| --- | --- | --- |
| ![side](docs/side.png) | ![pastel](docs/pastel.png) | ![collection](docs/collection.png) |

| 手機 Mobile | 手機開始畫面 Mobile menu |
| --- | --- |
| ![mobile](docs/mobile.png) | ![mobile menu](docs/mobile-start.png) |

---

## English

**ClawMaster HK** is a complete 3D claw machine arcade game. Every prize, the cabinet, the
glass, the marquee and the claw are procedural Three.js geometry — there are no models or
texture files. The physics (gantry acceleration, a damped spring-pendulum claw, grip strength,
slip probability, prize-chute detection, a pity gauge that guarantees a grip, and a
Hong-Kong-time seeded daily layout) is a pure TypeScript module with 30 unit tests.

Two themes (Mong Kok neon / daytime pastel), three play modes (Classic, 90-second Time Attack,
Daily Seed), a persistent trophy shelf with a 3D turntable for every prize, a power-up shop,
bilingual UI (繁體中文 / English), keyboard and touch controls, and synthesized Web Audio SFX.

```bash
npm install && npm run build && npm start
```

Verified with `npm test` (30 passing), `npx playwright test` (21 passing across three viewports),
`npm run lint`, `tsc --noEmit`, `next build`, and `npm audit` with zero vulnerabilities.

## License

MIT © 2026 Jacky — see [LICENSE](LICENSE).
