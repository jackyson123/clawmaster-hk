/**
 * ClawMaster HK — pure gameplay engine.
 *
 * No React, no Three.js, no DOM: just numbers in, numbers out, so the whole
 * "feel" of the machine (gantry motion, pendulum swing, grip strength, slip
 * chance, chute detection, pity gauge) is unit-testable and deterministic.
 *
 * Units: centimetres, seconds, grams. Scene units in Three.js are 1 unit = 1 cm.
 */

import { clamp } from "./rng";
import type { PlushieDef } from "./plushies";

/* ------------------------------------------------------------------ *
 * Machine geometry
 * ------------------------------------------------------------------ */

export const FIELD = {
  /** gantry travel limits */
  minX: -72,
  maxX: 72,
  minZ: -44,
  maxZ: 52,
  /** where prizes are piled up */
  pile: { x0: -66, x1: 66, z0: -40, z1: 24 },
  /** the prize hole in the floor, front-left of the cabinet */
  chute: { x0: -66, x1: -28, z0: 30, z1: 52 },
  /** claw arm length, used by the pendulum */
  armLength: 62,
  /** claw body height above the floor when retracted */
  restY: 118,
  /** floor surface of the play field */
  floorY: 22,
  /** height of the acrylic play mat */
  matY: 23,
} as const;

/* ------------------------------------------------------------------ *
 * Gantry + pendulum
 * ------------------------------------------------------------------ */

export interface ClawState {
  /** gantry position */
  x: number;
  z: number;
  /** gantry velocity */
  vx: number;
  vz: number;
  /** pendulum angle of the claw head (radians, + swings toward +x / +z) */
  swingX: number;
  swingZ: number;
  /** pendulum angular velocity */
  swingVX: number;
  swingVZ: number;
}

export interface ClawTuning {
  maxSpeed: number;
  accel: number;
  /** linear damping when the player lets go of a direction */
  friction: number;
  gravity: number;
  armLength: number;
  /** pendulum damping coefficient (1/s) */
  pendulumDamping: number;
  /** extra pendulum damping from the anti-swing stabiliser */
  antiSwingDamping: number;
}

export const DEFAULT_TUNING: ClawTuning = {
  maxSpeed: 54,
  accel: 210,
  friction: 22,
  gravity: 980,
  armLength: FIELD.armLength,
  pendulumDamping: 1.55,
  antiSwingDamping: 5.2,
};

export interface ClawInput {
  /** -1 = left, +1 = right */
  dx: number;
  /** -1 = back (away from player), +1 = front */
  dz: number;
  antiSwing?: boolean;
}

export function createClawState(x = 0, z = 10): ClawState {
  return { x, z, vx: 0, vz: 0, swingX: 0, swingZ: 0, swingVX: 0, swingVZ: 0 };
}

/**
 * Advance the gantry and its hanging claw by `dt` seconds.
 * Uses internal sub-steps of at most 1/120 s so the pendulum stays stable
 * no matter how badly a frame drops (headless software WebGL is slow).
 */
export function stepClaw(
  state: ClawState,
  input: ClawInput,
  dt: number,
  tuning: ClawTuning = DEFAULT_TUNING,
): ClawState {
  const total = clamp(dt, 0, 0.1);
  const h = 1 / 120;
  const steps = Math.max(1, Math.ceil(total / h));
  const step = total / steps;

  let { x, z, vx, vz, swingX, swingZ, swingVX, swingVZ } = state;

  const damping = tuning.pendulumDamping + (input.antiSwing ? tuning.antiSwingDamping : 0);
  const dx = clamp(input.dx, -1, 1);
  const dz = clamp(input.dz, -1, 1);

  for (let i = 0; i < steps; i += 1) {
    const prevVx = vx;
    const prevVz = vz;

    // --- gantry: accelerate toward the target velocity, then clamp speed
    if (dx !== 0) {
      const target = dx * tuning.maxSpeed;
      vx += clamp(target - vx, -tuning.accel * step, tuning.accel * step);
    } else {
      vx *= Math.exp(-tuning.friction * step);
    }
    if (dz !== 0) {
      const target = dz * tuning.maxSpeed;
      vz += clamp(target - vz, -tuning.accel * step, tuning.accel * step);
    } else {
      vz *= Math.exp(-tuning.friction * step);
    }

    x += vx * step;
    z += vz * step;

    if (x < FIELD.minX) {
      x = FIELD.minX;
      vx = 0;
    } else if (x > FIELD.maxX) {
      x = FIELD.maxX;
      vx = 0;
    }
    if (z < FIELD.minZ) {
      z = FIELD.minZ;
      vz = 0;
    } else if (z > FIELD.maxZ) {
      z = FIELD.maxZ;
      vz = 0;
    }

    // --- pendulum: a hanging claw lags behind the accelerating gantry
    const accelX = (vx - prevVx) / step;
    const accelZ = (vz - prevVz) / step;
    const g = tuning.gravity;
    const l = tuning.armLength;

    const angularX =
      -(g / l) * Math.sin(swingX) - damping * swingVX - (accelX / l) * Math.cos(swingX);
    const angularZ =
      -(g / l) * Math.sin(swingZ) - damping * swingVZ - (accelZ / l) * Math.cos(swingZ);

    swingVX += angularX * step;
    swingVZ += angularZ * step;
    swingX += swingVX * step;
    swingZ += swingVZ * step;

    // hard safety clamp so a stalled tab can never fling the claw sideways
    swingX = clamp(swingX, -0.5, 0.5);
    swingZ = clamp(swingZ, -0.5, 0.5);
  }

  return { x, z, vx, vz, swingX, swingZ, swingVX, swingVZ };
}

export interface Point2 {
  x: number;
  z: number;
}

/** World position of the claw tips: the pendulum offsets the head laterally. */
export function clawTip(state: ClawState, tuning: ClawTuning = DEFAULT_TUNING): Point2 {
  return {
    x: state.x + Math.sin(state.swingX) * tuning.armLength,
    z: state.z + Math.sin(state.swingZ) * tuning.armLength,
  };
}

export function swingMagnitude(state: ClawState): number {
  return Math.hypot(state.swingX, state.swingZ);
}

/** 0..1 pseudo-steady-state swing used for HUD feedback. */
export function swingMeter(state: ClawState): number {
  return clamp(swingMagnitude(state) / 0.16, 0, 1);
}

/* ------------------------------------------------------------------ *
 * Targets and grabbing
 * ------------------------------------------------------------------ */

export interface GrabTarget {
  id: string;
  x: number;
  z: number;
  radius: number;
  weight: number;
}

export interface GrabModifiers {
  /** 0 = none, 1 = 強爪卡 active */
  gripBoost: number;
  antiSwing: boolean;
  laser: boolean;
}

export const NO_MODIFIERS: GrabModifiers = { gripBoost: 0, antiSwing: false, laser: false };

/**
 * Normalised distance between the claw tips and a prize's centre of mass.
 * 0 = dead centre, 1 = the very edge of the prize, >1 = no contact at all.
 */
export function alignment(tip: Point2, target: GrabTarget): number {
  const distance = Math.hypot(tip.x - target.x, tip.z - target.z);
  return distance / (target.radius * 1.15);
}

export interface NearestTarget {
  target: GrabTarget;
  alignment: number;
}

/** Closest grabbable prize under the claw, or null when nothing is reachable. */
export function nearestTarget(tip: Point2, targets: readonly GrabTarget[]): NearestTarget | null {
  let best: NearestTarget | null = null;
  for (const target of targets) {
    const value = alignment(tip, target);
    if (value <= 1 && (best === null || value < best.alignment)) {
      best = { target, alignment: value };
    }
  }
  return best;
}

/**
 * Grip quality, 0..1.
 * A centred claw on a light prize is a sure grip; the edge, extra weight and
 * a swinging claw all cost grip. Laser alignment adds a small aim bonus.
 */
export function gripStrength(al: number, weight: number, mods: Partial<GrabModifiers> = {}): number {
  if (al > 1) return 0;
  const modsFull = { ...NO_MODIFIERS, ...mods };
  const contact = 1 - 0.78 * clamp(al, 0, 1);
  const weightPenalty = clamp(1 - (weight - 190) / 460, 0.3, 1);
  const boost = 1 + 0.18 * modsFull.gripBoost + (modsFull.laser ? 0.05 : 0) + (modsFull.antiSwing ? 0.03 : 0);
  return clamp(contact * weightPenalty * boost, 0, 1);
}

/** How much a swinging claw hurts the grab (0 .. 0.4). */
export function swingPenalty(swingX: number, swingZ: number): number {
  return clamp(0.6 * Math.hypot(swingX, swingZ), 0, 0.4);
}

export function slipProbability(grip: number, swingX: number, swingZ: number): number {
  const base = (0.74 - grip) * 1.05;
  return clamp(base + swingPenalty(swingX, swingZ), 0, 0.92);
}

export type GrabOutcome = "win" | "slip" | "miss";

export interface GrabResult {
  outcome: GrabOutcome;
  held: boolean;
  grip: number;
  slipChance: number;
  targetId: string | null;
  /** true when the pity gauge forced the grip */
  pityAssisted: boolean;
}

export interface ResolveGrabArgs {
  tip: Point2;
  targets: readonly GrabTarget[];
  swingX: number;
  swingZ: number;
  mods: Partial<GrabModifiers>;
  /** 0..1; 1 = full pity gauge */
  pity: number;
  rand: () => number;
}

/**
 * Resolve one drop. Deterministic for a given `rand`, so tests can pin every
 * branch: a miss (nothing under the claw), a slip (rolled and lost), a win.
 */
export function resolveGrab(args: ResolveGrabArgs): GrabResult {
  const { tip, targets, swingX, swingZ, pity, rand } = args;
  const near = nearestTarget(tip, targets);
  const pityFull = pity >= 1;

  if (!near) {
    // A full pity gauge forgives a slightly-off drop too: it is a *pity* gauge.
    const forgiving = pityFull ? nearMissTarget(tip, targets) : null;
    if (!forgiving) {
      return { outcome: "miss", held: false, grip: 0, slipChance: 1, targetId: null, pityAssisted: false };
    }
    return {
      outcome: "win",
      held: true,
      grip: Math.max(0.95, gripStrength(Math.min(forgiving.alignment, 1), forgiving.target.weight, args.mods)),
      slipChance: 0,
      targetId: forgiving.target.id,
      pityAssisted: true,
    };
  }

  const grip = gripStrength(near.alignment, near.target.weight, args.mods);

  if (pityFull) {
    return {
      outcome: "win",
      held: true,
      grip: Math.max(0.95, grip),
      slipChance: 0,
      targetId: near.target.id,
      pityAssisted: true,
    };
  }

  const slipChance = slipProbability(grip, swingX, swingZ);
  const held = rand() >= slipChance;
  return {
    outcome: held ? "win" : "slip",
    held,
    grip,
    slipChance,
    targetId: near.target.id,
    pityAssisted: false,
  };
}

/** Full pity still needs the claw near *something*: within 1.45 radius. */
function nearMissTarget(tip: Point2, targets: readonly GrabTarget[]): NearestTarget | null {
  let best: NearestTarget | null = null;
  for (const target of targets) {
    const distance = Math.hypot(tip.x - target.x, tip.z - target.z);
    const value = distance / (target.radius * 1.15);
    if (value <= 1.45 && (best === null || value < best.alignment)) {
      best = { target, alignment: value };
    }
  }
  return best;
}

/* ------------------------------------------------------------------ *
 * Pity gauge (保夾)
 * ------------------------------------------------------------------ */

export function pityAfter(previous: number, result: { held: boolean; weight: number }): number {
  if (result.held) return 0;
  const gain = clamp(0.2 + result.weight / 900, 0.2, 0.5);
  return clamp(previous + gain, 0, 1);
}

/* ------------------------------------------------------------------ *
 * Chute (the prize hole)
 * ------------------------------------------------------------------ */

/** True when a prize released at this spot falls into the prize chute. */
export function isOverChute(x: number, z: number, inset = 3): boolean {
  const { chute } = FIELD;
  return (
    x > chute.x0 + inset &&
    x < chute.x1 - inset &&
    z > chute.z0 + inset &&
    z < chute.z1 - inset
  );
}

/* ------------------------------------------------------------------ *
 * Deterministic layout
 * ------------------------------------------------------------------ */

export interface PlacedPlushie {
  id: string;
  x: number;
  z: number;
  /** y rotation so the pile does not look stamped out */
  rotation: number;
  /** visual tilt */
  tilt: number;
  /** stacking: some prizes rest on others */
  layer: number;
}

export interface LayoutOptions {
  count?: number;
  /** ids to include, in priority order (specials first) */
  order?: readonly string[];
}

/**
 * Pack prizes into the play field with a seeded, overlapping-but-readable
 * arrangement. Same seed + same catalog ⇒ identical layout, every time.
 */
export function layoutPlushies(
  catalog: readonly PlushieDef[],
  rand: () => number,
  options: LayoutOptions = {},
): PlacedPlushie[] {
  const { pile } = FIELD;
  const source = options.order
    ? options.order.map((id) => catalog.find((p) => p.id === id)).filter((p): p is PlushieDef => Boolean(p))
    : catalog;
  const count = clamp(options.count ?? source.length, 1, source.length);
  const placed: PlacedPlushie[] = [];

  for (let i = 0; i < count; i += 1) {
    const def = source[i];
    let candidate: PlacedPlushie | null = null;
    let bestFallback: PlacedPlushie | null = null;
    let bestClearance = -Infinity;

    for (let attempt = 0; attempt < 48; attempt += 1) {
      // bias toward the back/middle of the field so the front stays playable
      const t = Math.pow(rand(), 0.82);
      const x = pile.x0 + def.radius + rand() * (pile.x1 - pile.x0 - def.radius * 2);
      const z = pile.z0 + def.radius + t * (pile.z1 - pile.z0 - def.radius * 2);
      const rotation = rand() * Math.PI * 2;
      const tilt = (rand() - 0.5) * 0.18;
      const layer = rand() > 0.72 ? 1 : 0;
      const proposal: PlacedPlushie = { id: def.id, x, z, rotation, tilt, layer };

      let clearance = Infinity;
      for (const other of placed) {
        const otherDef = catalog.find((p) => p.id === other.id);
        const minGap = (def.radius + (otherDef?.radius ?? 14)) * 0.92;
        const gap = Math.hypot(proposal.x - other.x, proposal.z - other.z) - minGap;
        clearance = Math.min(clearance, gap);
      }

      if (clearance > 0) {
        candidate = proposal;
        break;
      }
      if (clearance > bestClearance) {
        bestClearance = clearance;
        bestFallback = proposal;
      }
    }

    placed.push(candidate ?? bestFallback ?? { id: def.id, x: 0, z: 0, rotation: 0, tilt: 0, layer: 0 });
  }

  return placed;
}

/** Keep the daily challenge honest: 10 prizes, secret one included once. */
export function dailyLayoutOrder(catalog: readonly PlushieDef[], rand: () => number): string[] {
  const ids = catalog.map((p) => p.id);
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, clamp(10, 1, shuffled.length));
}

/* ------------------------------------------------------------------ *
 * Scoring
 * ------------------------------------------------------------------ */

export function prizePoints(def: PlushieDef, mode: "classic" | "attack" | "daily"): number {
  const base = def.points;
  if (mode === "attack") return base * 2;
  return base;
}
