import {
  clawTip,
  createClawState,
  dailyLayoutOrder,
  FIELD,
  isOverChute,
  layoutPlushies,
  nearestTarget,
  pityAfter,
  prizePoints,
  resolveGrab,
  stepClaw,
  swingMeter,
  gripStrength,
  type ClawState,
  type GrabResult,
  type GrabTarget,
  type PlacedPlushie,
} from "@/lib/engine";
import type { Mode, ViewPreset } from "@/lib/modeTypes";
import {
  CLASSIC_REFILL_TOKENS,
  DAILY_PRIZE_COUNT,
  MODE_BY_ID,
  SHOP_ITEMS,
  type BoostState,
  type Lang,
  type ThemeId,
} from "@/lib/gameConfig";
import { GameAudio } from "@/lib/audio";
import { PLUSHIES, getPlushie } from "@/lib/plushies";
import { dailySeed, hongKongDateKey, mulberry32, type Rand } from "@/lib/rng";
import { SceneController } from "@/lib/scene/sceneController";
import type { SaveState } from "@/lib/storage";
import { addPrize, writeSave } from "@/lib/storage";
import { modeName, plushieName } from "@/lib/i18n";

export type Phase = "ready" | "aim" | "descend" | "close" | "lift" | "carry" | "release" | "return" | "over";

export interface HudState {
  phase: Phase;
  running: boolean;
  tokens: number | null;
  tokensUsed: number;
  score: number;
  timeLeft: number | null;
  pity: number;
  prizesLeft: number;
  totalPrizes: number;
  targetId: string | null;
  targetName: string | null;
  grip: number | null;
  swing: number;
  boosts: BoostState;
  combo: number;
  cleared: boolean;
  view: ViewPreset;
  points: number;
  collection: number;
}

export interface GameEvent {
  id: number;
  kind: "win" | "slip" | "miss" | "pity" | "info" | "end" | "refill" | "start" | "clear" | "boost";
  title: string;
  detail?: string;
  prizeId?: string;
  points?: number;
}

export interface RunSummary {
  mode: Mode;
  score: number;
  prizes: Array<{ id: string; count: number }>;
  tokensUsed: number;
  grabs: number;
  wins: number;
  cleared: boolean;
  bestAttack: boolean;
  dailyBest: boolean;
}

export interface ClawGameOptions {
  canvas: HTMLCanvasElement;
  mode: Mode;
  lang: Lang;
  theme: ThemeId;
  muted: boolean;
  view: ViewPreset;
  save: SaveState;
  onEvent: (event: GameEvent) => void;
  onSave: (save: SaveState) => void;
  onHud: (hud: HudState) => void;
  onViewChange: (view: ViewPreset) => void;
  onOver: (summary: RunSummary) => void;
}

const DROP_Y = 46;
const DESCEND_TIME = 0.46;
const CLOSE_TIME = 0.22;
const LIFT_TIME = 0.56;
const CARRY_TIME = 0.88;
const RETURN_TIME = 0.62;
const RELEASE_TIME = 0.24;

export class ClawGame {
  private scene: SceneController;
  private audio = new GameAudio();
  private claw: ClawState = createClawState(0, 12);
  private layout: PlacedPlushie[] = [];
  private targets: GrabTarget[] = [];
  private rand: Rand;
  private mode: Mode;
  private lang: Lang;
  private view: ViewPreset;
  private save: SaveState;

  private phase: Phase = "ready";
  private phaseTime = 0;
  private running = false;
  private tokens: number | null;
  private tokensUsed = 0;
  private score = 0;
  private pity = 0;
  private combo = 0;
  private grabs = 0;
  private wins = 0;
  private cleared = false;
  private timeLeft: number | null = null;
  private lastTickSecond = -1;
  private refillTimer = 0;
  private pending: GrabResult | null = null;
  private input = { dx: 0, dz: 0 };
  private aimReturn = { x: 0, z: 12 };
  private returnFrom = { x: 0, z: 12 };
  private boostCharges: BoostState = { strongGrip: 0, antiSwing: 0, laser: 0 };
  private usedBoostThisDrop = { strongGrip: false, antiSwing: false, laser: false };
  private runPrizes = new Map<string, number>();
  private hoverTargetId: string | null = null;

  private raf = 0;
  private lastFrame = 0;
  private elapsed = 0;
  private hudTick = 0;
  private hudSignature = "";
  private eventId = 0;
  private disposed = false;

  constructor(private options: ClawGameOptions) {
    this.mode = options.mode;
    this.lang = options.lang;
    this.view = options.view;
    this.save = options.save;
    this.boostCharges = { ...options.save.boosts };
    this.rand = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    this.scene = new SceneController(options.canvas, options.theme);
    this.scene.setView(options.view, true);
    this.audio.setMuted(options.muted);
    this.tokens = MODE_BY_ID[this.mode].tokens;
    this.buildLayout();
    this.attachInput();
    this.lastFrame = performance.now();
    this.loop(this.lastFrame);
  }

  /* -------------------------------------------------- setup */

  private buildLayout(): void {
    const dateKey = hongKongDateKey();
    if (this.mode === "daily") {
      const seed = dailySeed(dateKey);
      const rand = mulberry32(seed);
      const order = dailyLayoutOrder(PLUSHIES, rand);
      this.layout = layoutPlushies(PLUSHIES, rand, { count: DAILY_PRIZE_COUNT, order });
    } else {
      const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
      this.layout = layoutPlushies(PLUSHIES, mulberry32(seed));
    }
    this.targets = this.layout.map((item) => {
      const def = getPlushie(item.id);
      return { id: item.id, x: item.x, z: item.z, radius: def.radius, weight: def.weight };
    });
    this.scene.setPrizes(this.layout);
  }

  private attachInput(): void {
    if (typeof window === "undefined") return;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  private detachInput(): void {
    if (typeof window === "undefined") return;
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
  }

  private keys = new Set<string>();

  private onKeyDown = (event: KeyboardEvent): void => {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === "Space") {
      if (!event.repeat) this.drop();
      return;
    }
    if (event.code === "KeyV" && !event.repeat) {
      this.cycleView();
      return;
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) {
      this.keys.add(event.code);
      this.syncInput();
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (this.keys.delete(event.code)) this.syncInput();
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.syncInput();
  };

  private syncInput(): void {
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA");
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD");
    const up = this.keys.has("ArrowUp") || this.keys.has("KeyW");
    const down = this.keys.has("ArrowDown") || this.keys.has("KeyS");
    this.input.dx = (right ? 1 : 0) - (left ? 1 : 0);
    this.input.dz = (down ? 1 : 0) - (up ? 1 : 0);
  }

  /* -------------------------------------------------- public API */

  start(): void {
    if (this.phase !== "ready" && this.phase !== "over") return;
    this.running = true;
    this.phase = "aim";
    this.phaseTime = 0;
    this.tokens = MODE_BY_ID[this.mode].tokens;
    this.tokensUsed = 0;
    this.score = 0;
    this.pity = 0;
    this.combo = 0;
    this.grabs = 0;
    this.wins = 0;
    this.cleared = false;
    this.runPrizes.clear();
    this.timeLeft = MODE_BY_ID[this.mode].duration;
    this.refillTimer = 0;
    this.lastTickSecond = -1;
    this.claw = createClawState(0, 12);
    this.buildLayout();
    this.audio.resume();
    this.audio.coin();
    this.emit({
      kind: "start",
      title: modeName(this.mode, this.lang),
      detail: this.mode === "attack" ? "90s" : undefined,
    });
    this.pushHud(true);
  }

  restart(): void {
    this.phase = "over";
    this.start();
  }

  drop(): void {
    if (this.phase !== "aim" || !this.running) return;
    if (this.tokens !== null && this.tokens <= 0) {
      this.audio.error();
      return;
    }

    this.tokensUsed += 1;
    if (this.tokens !== null) this.tokens -= 1;
    this.grabs += 1;

    this.aimReturn = { x: this.claw.x, z: this.claw.z };
    const tip = clawTip(this.claw);

    const mods = {
      gripBoost: this.boostCharges.strongGrip > 0 ? 1 : 0,
      antiSwing: this.boostCharges.antiSwing > 0,
      laser: this.boostCharges.laser > 0,
    };
    this.usedBoostThisDrop = {
      strongGrip: mods.gripBoost > 0,
      antiSwing: mods.antiSwing,
      laser: mods.laser,
    };

    const result = resolveGrab({
      tip,
      targets: this.targets,
      swingX: this.claw.swingX,
      swingZ: this.claw.swingZ,
      mods,
      pity: this.pity,
      rand: this.rand,
    });
    this.pending = result;

    this.phase = "descend";
    this.phaseTime = 0;
    this.claw.vx = 0;
    this.claw.vz = 0;
    this.input = { dx: 0, dz: 0 };
    this.keys.clear();
    this.audio.resume();
    this.audio.coin();
    this.audio.drop();
    this.pushHud(true);
  }

  setDirection(dx: number, dz: number): void {
    this.input = { dx, dz };
    if (dx !== 0 || dz !== 0) this.audio.resume();
  }

  setView(view: ViewPreset): void {
    this.view = view;
    this.scene.setView(view);
    this.options.onViewChange(view);
    this.pushHud(true);
  }

  cycleView(): void {
    const order: ViewPreset[] = ["front", "side", "iso"];
    const next = order[(order.indexOf(this.view) + 1) % order.length];
    this.setView(next);
  }

  setLang(lang: Lang): void {
    this.lang = lang;
    this.pushHud(true);
  }

  setTheme(theme: ThemeId): void {
    this.scene.setTheme(theme);
  }

  setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  buyBoost(id: "strongGrip" | "antiSwing" | "laser"): boolean {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (!item) return false;
    if (this.save.points < item.cost) {
      this.audio.error();
      return false;
    }
    this.save = {
      ...this.save,
      points: this.save.points - item.cost,
      boosts: { ...this.save.boosts, [id]: this.save.boosts[id] + item.charges },
    };
    this.boostCharges = { ...this.save.boosts };
    this.persist();
    this.audio.coin();
    this.emit({ kind: "boost", title: this.lang === "zh" ? item.nameZh : item.nameEn });
    this.pushHud(true);
    return true;
  }

  getHud(): HudState {
    return this.snapshot();
  }

  getSceneStats(): { objects: number; triangles: number } {
    return this.scene.getStats();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.detachInput();
    this.audio.dispose();
    this.scene.dispose();
  }

  /* -------------------------------------------------- game loop */

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.0005, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.elapsed += dt;
    this.phaseTime += dt;

    if (this.running && this.timeLeft !== null && this.phase !== "over") {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const second = Math.ceil(this.timeLeft);
      if (second <= 5 && second !== this.lastTickSecond && second > 0) {
        this.lastTickSecond = second;
        this.audio.tick();
      }
      if (this.timeLeft <= 0) this.finish();
    }

    if (this.phase === "aim") {
      const antiSwing = this.boostCharges.antiSwing > 0;
      this.claw = stepClaw(this.claw, { ...this.input, antiSwing }, dt);
      this.updateHover();
      if (this.input.dx !== 0 || this.input.dz !== 0) {
        this.audio.startMotor();
      } else {
        this.audio.stopMotor();
      }
      if (this.tokens === 0 && this.mode === "classic" && !this.refillPending()) {
        this.refillTimer += dt;
        if (this.refillTimer > 1.1) {
          this.refillTimer = 0;
          if (this.tokens !== null) {
            this.tokens += CLASSIC_REFILL_TOKENS;
            this.emit({
              kind: "refill",
              title: this.lang === "zh" ? "代幣自動補充" : "Tokens refilled",
              detail: `+${CLASSIC_REFILL_TOKENS}`,
            });
            this.audio.coin();
          }
        }
      }
    } else if (this.phase !== "over" && this.phase !== "ready") {
      this.claw = stepClaw(this.claw, { dx: 0, dz: 0 }, dt);
    }

    this.advancePhase(dt);
    this.applyClawPose();
    this.scene.update(dt, this.elapsed);

    this.hudTick += dt;
    if (this.hudTick > 0.08) {
      this.hudTick = 0;
      this.pushHud();
    }
  };

  private refillPending(): boolean {
    return this.tokens !== 0;
  }

  private updateHover(): void {
    const tip = clawTip(this.claw);
    const near = nearestTarget(tip, this.targets);
    this.hoverTargetId = near?.target.id ?? null;
    const laser = this.boostCharges.laser > 0;
    this.scene.setLaser(laser, Boolean(near));
  }

  private advancePhase(dt: number): void {
    if (this.phase === "ready" || this.phase === "aim" || this.phase === "over") return;

    const t = this.phaseTime;
    switch (this.phase) {
      case "descend": {
        if (t >= DESCEND_TIME) {
          this.phase = "close";
          this.phaseTime = 0;
          this.audio.snap();
          if (this.pending?.held && this.pending.targetId) {
            this.scene.attachPrize(this.pending.targetId);
          }
        }
        break;
      }
      case "close": {
        if (t >= CLOSE_TIME) {
          this.phase = "lift";
          this.phaseTime = 0;
        }
        break;
      }
      case "lift": {
        if (t >= LIFT_TIME) {
          const result = this.pending;
          if (!result || !result.held) {
            // nothing in the claw: settle the failed drop, then go back
            this.completeFailedDrop();
            this.returnFrom = { x: this.claw.x, z: this.claw.z };
            this.phase = "return";
            this.phaseTime = 0;
            break;
          }
          this.phase = "carry";
          this.phaseTime = 0;
          this.audio.startMotor();
        }
        break;
      }
      case "carry": {
        const k = Math.min(1, t / CARRY_TIME);
        const chuteX = (FIELD.chute.x0 + FIELD.chute.x1) / 2;
        const chuteZ = (FIELD.chute.z0 + FIELD.chute.z1) / 2;
        const follow = Math.min(1, dt * 9);
        this.claw.x += (chuteX - this.claw.x) * follow;
        this.claw.z += (chuteZ - this.claw.z) * follow;
        this.claw.swingX *= 0.98;
        this.claw.swingZ *= 0.98;
        if (k >= 1) {
          this.claw.x = chuteX;
          this.claw.z = chuteZ;
          this.audio.stopMotor();
          this.phase = "release";
          this.phaseTime = 0;
          const result = this.pending;
          if (result?.held && result.targetId) {
            this.registerWin(result.targetId);
          }
        }
        break;
      }
      case "release": {
        if (t >= RELEASE_TIME) {
          this.returnFrom = { x: this.claw.x, z: this.claw.z };
          this.phase = "return";
          this.phaseTime = 0;
        }
        break;
      }
      case "return": {
        const k = Math.min(1, t / RETURN_TIME);
        const ease = 1 - Math.pow(1 - k, 2);
        this.claw.x = this.returnFrom.x + (this.aimReturn.x - this.returnFrom.x) * ease;
        this.claw.z = this.returnFrom.z + (this.aimReturn.z - this.returnFrom.z) * ease;
        if (t >= RETURN_TIME) {
          this.claw.x = this.aimReturn.x;
          this.claw.z = this.aimReturn.z;
          this.phase = "aim";
          this.phaseTime = 0;
          this.pending = null;
          this.usedBoostThisDrop = { strongGrip: false, antiSwing: false, laser: false };
          this.checkClear();
        }
        break;
      }
      default:
        break;
    }
  }

  private completeFailedDrop(): void {
    const result = this.pending;
    if (!result) return;
    if (result.outcome === "slip" && result.targetId) {
      const entry = this.layout.find((p) => p.id === result.targetId);
      if (entry) this.scene.dropToFloor(result.targetId, entry.x, entry.z);
    }
    const def = result.targetId ? getPlushie(result.targetId) : null;
    this.pity = pityAfter(this.pity, { held: false, weight: def?.weight ?? 260 });
    this.combo = 0;
    this.audio.slip();
    this.emit({
      kind: result.outcome === "miss" ? "miss" : "slip",
      title:
        result.outcome === "miss"
          ? this.lang === "zh"
            ? "差少少，再試"
            : "So close — try again"
          : this.lang === "zh"
            ? "甩咗！"
            : "It slipped!",
      detail: def ? plushieName(def, this.lang) : undefined,
      prizeId: result.targetId ?? undefined,
    });
    this.save = {
      ...this.save,
      aggregates: { ...this.save.aggregates, grabs: this.save.aggregates.grabs + 1 },
    };
    this.persist();
    this.pushHud(true);
  }

  private registerWin(id: string): void {
    const def = getPlushie(id);
    const points = prizePoints(def, this.mode);

    this.scene.dropToChute(id);
    this.targets = this.targets.filter((t) => t.id !== id);
    this.layout = this.layout.filter((p) => p.id !== id);
    this.runPrizes.set(id, (this.runPrizes.get(id) ?? 0) + 1);

    this.score += points;
    this.wins += 1;
    this.combo += 1;
    this.pity = 0;
    this.pending = null;

    this.save = addPrize(this.save, id, points);
    if (this.mode === "attack") {
      this.save = { ...this.save, bestAttack: Math.max(this.save.bestAttack, this.score) };
    }
    this.persist();

    if (def.rarity === "secret") {
      this.audio.bigWin(def.pitch);
    } else {
      this.audio.win(def.pitch);
    }

    this.emit({
      kind: "win",
      title: this.lang === "zh" ? "夾中啦！" : "Got it!",
      detail: plushieName(def, this.lang),
      prizeId: id,
      points,
    });

    // spend a charge of each boost that was used on this drop
    this.consumeBoosts();
    this.pushHud(true);
  }

  private consumeBoosts(): void {
    const next: BoostState = { ...this.save.boosts };
    let changed = false;
    for (const key of ["strongGrip", "antiSwing", "laser"] as const) {
      if (this.usedBoostThisDrop[key] && next[key] > 0) {
        next[key] -= 1;
        changed = true;
      }
    }
    if (changed) {
      this.save = { ...this.save, boosts: next };
      this.boostCharges = { ...next };
      this.persist();
    }
  }

  private checkClear(): void {
    if (this.targets.length > 0 || this.cleared) return;
    this.cleared = true;

    if (this.mode === "attack") {
      this.emit({
        kind: "clear",
        title: this.lang === "zh" ? "清台成功！" : "Machine cleared!",
        detail: modeName(this.mode, this.lang),
      });
      this.finish();
      return;
    }

    if (this.mode === "daily") {
      const dateKey = hongKongDateKey();
      const prev = this.save.daily.dateKey === dateKey ? this.save.daily : { dateKey, bestTokens: null, cleared: false };
      const best =
        prev.bestTokens === null || this.tokensUsed < prev.bestTokens ? this.tokensUsed : prev.bestTokens;
      this.save = {
        ...this.save,
        daily: { dateKey, bestTokens: best, cleared: true },
      };
      this.persist();
      this.emit({
        kind: "clear",
        title: this.lang === "zh" ? "清台成功！" : "Machine cleared!",
        detail: this.lang === "zh" ? `用咗 ${this.tokensUsed} 個代幣` : `${this.tokensUsed} tokens`,
      });
      this.finish();
      return;
    }

    // classic: refill the machine and keep playing
    this.audio.bigWin(1.1);
    this.emit({
      kind: "clear",
      title: this.lang === "zh" ? "清台成功！機台重新補貨" : "Machine cleared — restocked!",
      detail: this.lang === "zh" ? "繼續玩" : "Keep playing",
    });
    this.layout = [];
    this.targets = [];
    setTimeout(() => {
      if (this.disposed || this.phase === "over") return;
      this.cleared = false;
      this.buildLayout();
      this.pushHud(true);
    }, 1400);
  }

  private finish(): void {
    if (!this.running) return;
    this.running = false;
    this.audio.stopMotor();
    this.phase = "over";
    this.phaseTime = 0;

    let bestAttack = false;
    let dailyBest = false;
    if (this.mode === "attack" && this.score > this.save.bestAttack) {
      bestAttack = true;
      this.save = { ...this.save, bestAttack: this.score };
    }
    if (this.mode === "daily") {
      const dateKey = hongKongDateKey();
      const prev = this.save.daily;
      const bestTokens = prev.dateKey === dateKey ? prev.bestTokens : null;
      dailyBest = bestTokens !== null && this.tokensUsed <= bestTokens;
      if (prev.dateKey !== dateKey) {
        this.save = { ...this.save, daily: { dateKey, bestTokens: null, cleared: false } };
      }
    }
    this.persist();

    const summary: RunSummary = {
      mode: this.mode,
      score: this.score,
      prizes: [...this.runPrizes.entries()].map(([id, count]) => ({ id, count })),
      tokensUsed: this.tokensUsed,
      grabs: this.grabs,
      wins: this.wins,
      cleared: this.cleared,
      bestAttack,
      dailyBest,
    };
    this.options.onOver(summary);
    this.emit({
      kind: "end",
      title: this.lang === "zh" ? "本局完結" : "Run complete",
      detail: `${this.score}`,
    });
    this.pushHud(true);
  }

  /* -------------------------------------------------- helpers */

  private applyClawPose(): void {
    let headY: number = FIELD.restY;
    let open = 1;
    const t = this.phaseTime;

    switch (this.phase) {
      case "descend": {
        const k = Math.min(1, t / DESCEND_TIME);
        headY = FIELD.restY + (DROP_Y - FIELD.restY) * (k * k);
        open = 1;
        break;
      }
      case "close": {
        const k = Math.min(1, t / CLOSE_TIME);
        headY = DROP_Y;
        open = 1 - k;
        break;
      }
      case "lift": {
        const k = Math.min(1, t / LIFT_TIME);
        headY = DROP_Y + (FIELD.restY - DROP_Y) * (1 - Math.pow(1 - k, 2));
        open = 0;
        break;
      }
      case "carry":
      case "release": {
        headY = FIELD.restY;
        open = 0;
        break;
      }
      case "return": {
        const k = Math.min(1, t / RETURN_TIME);
        headY = FIELD.restY;
        open = k;
        break;
      }
      default: {
        headY = FIELD.restY;
        open = 1;
      }
    }

    if (this.phase === "release") {
      open = Math.min(1, t / RELEASE_TIME);
    }

    this.scene.setClawPose({
      x: this.claw.x,
      z: this.claw.z,
      headY,
      open,
      swingX: this.claw.swingX,
      swingZ: this.claw.swingZ,
    });
  }

  private snapshot(): HudState {
    const tip = clawTip(this.claw);
    const near = nearestTarget(tip, this.targets);
    const targetDef = near ? getPlushie(near.target.id) : null;
    const grip = near
      ? gripStrength(near.alignment, near.target.weight, {
          gripBoost: this.boostCharges.strongGrip > 0 ? 1 : 0,
          antiSwing: this.boostCharges.antiSwing > 0,
          laser: this.boostCharges.laser > 0,
        })
      : null;

    return {
      phase: this.phase,
      running: this.running,
      tokens: this.mode === "attack" ? null : this.tokens,
      tokensUsed: this.tokensUsed,
      score: this.score,
      timeLeft: this.timeLeft,
      pity: this.pity,
      prizesLeft: this.targets.length,
      totalPrizes: this.mode === "daily" ? DAILY_PRIZE_COUNT : PLUSHIES.length,
      targetId: near?.target.id ?? null,
      targetName: targetDef ? plushieName(targetDef, this.lang) : null,
      grip,
      swing: swingMeter(this.claw),
      boosts: { ...this.save.boosts },
      combo: this.combo,
      cleared: this.cleared,
      view: this.view,
      points: this.save.points,
      collection: Object.values(this.save.collection).filter((n) => n > 0).length,
    };
  }

  private pushHud(force = false): void {
    const hud = this.snapshot();
    const signature = [
      hud.phase,
      hud.tokens,
      hud.score,
      hud.timeLeft === null ? "-" : Math.ceil(hud.timeLeft),
      hud.pity.toFixed(2),
      hud.prizesLeft,
      hud.targetId,
      hud.grip === null ? "-" : hud.grip.toFixed(2),
      hud.swing.toFixed(2),
      hud.boosts.strongGrip,
      hud.boosts.antiSwing,
      hud.boosts.laser,
      hud.points,
      hud.combo,
      hud.view,
    ].join("|");
    if (!force && signature === this.hudSignature) return;
    this.hudSignature = signature;
    this.options.onHud(hud);
  }

  private persist(): void {
    writeSave(this.save);
    this.options.onSave(this.save);
  }

  private emit(event: Omit<GameEvent, "id">): void {
    this.eventId += 1;
    this.options.onEvent({ ...event, id: this.eventId });
  }

  /** used by tests and debug: current claw tip in field coordinates */
  debugTip(): { x: number; z: number } {
    return clawTip(this.claw);
  }

  isOverChuteDebug(x: number, z: number): boolean {
    return isOverChute(x, z);
  }
}
