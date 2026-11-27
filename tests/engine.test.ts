import { describe, expect, it } from "vitest";
import {
  DEFAULT_TUNING,
  FIELD,
  alignment,
  clawTip,
  createClawState,
  dailyLayoutOrder,
  gripStrength,
  isOverChute,
  layoutPlushies,
  nearestTarget,
  pityAfter,
  prizePoints,
  resolveGrab,
  slipProbability,
  stepClaw,
  swingPenalty,
  type GrabTarget,
} from "@/lib/engine";
import { PLUSHIES, getPlushie } from "@/lib/plushies";
import { dailySeed, hongKongDateKey, mulberry32 } from "@/lib/rng";

const target = (over: Partial<GrabTarget> = {}): GrabTarget => ({
  id: "pineapple-bun",
  x: 0,
  z: 0,
  radius: 15,
  weight: 210,
  ...over,
});

describe("gantry movement", () => {
  it("never leaves the cabinet, even under chaotic input", () => {
    let state = createClawState(0, 0);
    const rand = mulberry32(7);
    for (let i = 0; i < 3000; i += 1) {
      state = stepClaw(
        state,
        { dx: Math.round(rand() * 2 - 1), dz: Math.round(rand() * 2 - 1) },
        1 / 60,
      );
      expect(state.x).toBeGreaterThanOrEqual(FIELD.minX);
      expect(state.x).toBeLessThanOrEqual(FIELD.maxX);
      expect(state.z).toBeGreaterThanOrEqual(FIELD.minZ);
      expect(state.z).toBeLessThanOrEqual(FIELD.maxZ);
    }
  });

  it("moves toward the held direction and stops when released", () => {
    let state = createClawState(0, 0);
    for (let i = 0; i < 60; i += 1) state = stepClaw(state, { dx: 1, dz: 0 }, 1 / 60);
    expect(state.x).toBeGreaterThan(10);
    const restingX = state.x;
    for (let i = 0; i < 120; i += 1) state = stepClaw(state, { dx: 0, dz: 0 }, 1 / 60);
    expect(Math.abs(state.x - restingX)).toBeLessThan(3);
    expect(Math.abs(state.vx)).toBeLessThan(0.4);
  });

  it("is frame-rate independent within a tolerance", () => {
    let a = createClawState(0, 0);
    let b = createClawState(0, 0);
    for (let i = 0; i < 30; i += 1) a = stepClaw(a, { dx: 1, dz: 0 }, 1 / 60);
    for (let i = 0; i < 15; i += 1) b = stepClaw(b, { dx: 1, dz: 0 }, 1 / 30);
    expect(Math.abs(a.x - b.x)).toBeLessThan(6);
  });
});

describe("pendulum swing", () => {
  it("damps a free swing to rest", () => {
    let state = { ...createClawState(), swingX: 0.4, swingVX: 0 };
    const start = Math.abs(state.swingX);
    for (let i = 0; i < 90; i += 1) state = stepClaw(state, { dx: 0, dz: 0 }, 1 / 60);
    const afterOneAndAHalf = Math.abs(state.swingX);
    expect(afterOneAndAHalf).toBeLessThan(start * 0.5);
    for (let i = 0; i < 300; i += 1) state = stepClaw(state, { dx: 0, dz: 0 }, 1 / 60);
    expect(Math.abs(state.swingX)).toBeLessThan(0.02);
  });

  it("lags behind an accelerating gantry", () => {
    let state = createClawState(0, 0);
    for (let i = 0; i < 20; i += 1) state = stepClaw(state, { dx: 1, dz: 0 }, 1 / 60);
    expect(state.swingX).toBeLessThan(-0.005);
    const tip = clawTip(state);
    expect(tip.x).toBeLessThan(state.x);
  });

  it("swings less with the anti-swing stabiliser", () => {
    let plain = createClawState(-40, 0);
    let steady = createClawState(-40, 0);
    let plainPeak = 0;
    let steadyPeak = 0;
    for (let i = 0; i < 120; i += 1) {
      plain = stepClaw(plain, { dx: 1, dz: 0, antiSwing: false }, 1 / 60);
      steady = stepClaw(steady, { dx: 1, dz: 0, antiSwing: true }, 1 / 60);
      plainPeak = Math.max(plainPeak, Math.abs(plain.swingX));
      steadyPeak = Math.max(steadyPeak, Math.abs(steady.swingX));
    }
    expect(steadyPeak).toBeLessThan(plainPeak);
  });

  it("offsets the claw tips by the arm length", () => {
    const state = { ...createClawState(10, -5), swingX: 0.2, swingZ: -0.1 };
    const tip = clawTip(state);
    expect(tip.x).toBeCloseTo(10 + Math.sin(0.2) * DEFAULT_TUNING.armLength, 5);
    expect(tip.z).toBeCloseTo(-5 + Math.sin(-0.1) * DEFAULT_TUNING.armLength, 5);
  });
});

describe("alignment and grip", () => {
  it("scores a centred claw at zero and the outer edge at one", () => {
    expect(alignment({ x: 0, z: 0 }, target())).toBe(0);
    expect(alignment({ x: 15 * 1.15, z: 0 }, target())).toBeCloseTo(1, 5);
  });

  it("finds the closest prize only when it is reachable", () => {
    const far = { ...target({ id: "tram", x: 40, z: 0, radius: 17 }) };
    const near = { ...target({ id: "egg-tart", x: 2, z: 1 }) };
    const found = nearestTarget({ x: 0, z: 0 }, [far, near]);
    expect(found?.target.id).toBe("egg-tart");
    expect(nearestTarget({ x: -70, z: -40 }, [far, near])).toBeNull();
  });

  it("falls off with distance from the prize centre", () => {
    const centre = gripStrength(0, 210);
    const nearEdge = gripStrength(0.5, 210);
    const edge = gripStrength(0.95, 210);
    expect(centre).toBeGreaterThan(nearEdge);
    expect(nearEdge).toBeGreaterThan(edge);
    expect(edge).toBeGreaterThan(0);
  });

  it("costs grip for heavier prizes and returns zero when out of reach", () => {
    expect(gripStrength(0, 190)).toBeGreaterThan(gripStrength(0, 330));
    expect(gripStrength(0, 330)).toBeGreaterThan(gripStrength(0, 420));
    expect(gripStrength(1.2, 210)).toBe(0);
  });

  it("boosts grip for the strong-grip card", () => {
    expect(gripStrength(0.4, 330, { gripBoost: 1 })).toBeGreaterThan(gripStrength(0.4, 330));
    expect(gripStrength(0.4, 330, { laser: true })).toBeGreaterThan(gripStrength(0.4, 330));
  });
});

describe("slip chance", () => {
  it("falls as grip improves", () => {
    expect(slipProbability(0.2, 0, 0)).toBeGreaterThan(slipProbability(0.6, 0, 0));
    expect(slipProbability(0.9, 0, 0)).toBe(0);
  });

  it("rises with a swinging claw and caps out", () => {
    expect(slipProbability(0.5, 0.3, 0)).toBeGreaterThan(slipProbability(0.5, 0, 0));
    expect(slipProbability(0.1, 1, 1)).toBeLessThanOrEqual(0.92);
    expect(swingPenalty(1, 1)).toBeLessThanOrEqual(0.4);
  });
});

describe("grab resolution", () => {
  const goodArgs = {
    tip: { x: 0, z: 0 },
    targets: [target()],
    swingX: 0,
    swingZ: 0,
    mods: {},
    pity: 0,
  };

  it("holds a well-centred light prize even on a bad roll", () => {
    const result = resolveGrab({ ...goodArgs, rand: () => 0.999 });
    expect(result.held).toBe(true);
    expect(result.outcome).toBe("win");
    expect(result.slipChance).toBe(0);
  });

  it("slips when the roll lands under the slip chance", () => {
    const result = resolveGrab({
      tip: { x: 12, z: 0 },
      targets: [target({ weight: 420, id: "golden-bun" })],
      swingX: 0.18,
      swingZ: 0.1,
      mods: {},
      pity: 0,
      rand: () => 0,
    });
    expect(result.outcome).toBe("slip");
    expect(result.slipChance).toBeGreaterThan(0);
  });

  it("misses when nothing is under the claw", () => {
    const result = resolveGrab({ ...goodArgs, tip: { x: 60, z: 40 }, rand: () => 0.5 });
    expect(result.outcome).toBe("miss");
    expect(result.targetId).toBeNull();
  });

  it("guarantees the grip when the pity gauge is full", () => {
    const result = resolveGrab({ ...goodArgs, tip: { x: 16, z: 0 }, pity: 1, rand: () => 0 });
    expect(result.held).toBe(true);
    expect(result.pityAssisted).toBe(true);
    expect(result.grip).toBeGreaterThanOrEqual(0.95);
  });

  it("still needs a prize nearby even with a full pity gauge", () => {
    const result = resolveGrab({ ...goodArgs, tip: { x: 60, z: 40 }, pity: 1, rand: () => 0 });
    expect(result.held).toBe(false);
    expect(result.outcome).toBe("miss");
  });
});

describe("pity gauge", () => {
  it("fills after repeated failures and resets on a win", () => {
    let pity = 0;
    for (let i = 0; i < 4; i += 1) pity = pityAfter(pity, { held: false, weight: 330 });
    expect(pity).toBe(1);
    expect(pityAfter(pity, { held: true, weight: 330 })).toBe(0);
  });

  it("never exceeds one", () => {
    expect(pityAfter(0.95, { held: false, weight: 420 })).toBe(1);
  });
});

describe("chute detection", () => {
  it("only accepts prizes dropped over the hole", () => {
    const cx = (FIELD.chute.x0 + FIELD.chute.x1) / 2;
    const cz = (FIELD.chute.z0 + FIELD.chute.z1) / 2;
    expect(isOverChute(cx, cz)).toBe(true);
    expect(isOverChute(0, 0)).toBe(false);
    expect(isOverChute(FIELD.chute.x0 + 1, cz)).toBe(false);
    expect(isOverChute(cx, FIELD.chute.z1 - 1)).toBe(false);
  });
});

describe("deterministic layout", () => {
  const withinPile = (x: number, z: number, radius: number) =>
    x > FIELD.pile.x0 - 1 &&
    x < FIELD.pile.x1 + 1 &&
    z > FIELD.pile.z0 - 1 &&
    z < FIELD.pile.z1 + 1 &&
    radius > 0;

  it("repeats exactly for the same seed", () => {
    const a = layoutPlushies(PLUSHIES, mulberry32(1234));
    const b = layoutPlushies(PLUSHIES, mulberry32(1234));
    expect(a).toEqual(b);
    expect(a).toHaveLength(12);
  });

  it("differs for a different seed", () => {
    const a = layoutPlushies(PLUSHIES, mulberry32(1));
    const b = layoutPlushies(PLUSHIES, mulberry32(2));
    expect(a).not.toEqual(b);
  });

  it("keeps every prize inside the play field", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const placed = layoutPlushies(PLUSHIES, mulberry32(seed * 977 + 5));
      for (const item of placed) {
        const def = getPlushie(item.id);
        expect(withinPile(item.x, item.z, def.radius)).toBe(true);
      }
    }
  });

  it("gives the daily challenge ten distinct prizes in a stable order", () => {
    const seed = dailySeed("2026-11-27");
    const first = dailyLayoutOrder(PLUSHIES, mulberry32(seed));
    const second = dailyLayoutOrder(PLUSHIES, mulberry32(seed));
    expect(first).toEqual(second);
    expect(first).toHaveLength(10);
    expect(new Set(first).size).toBe(10);
  });
});

describe("Hong Kong time", () => {
  it("rolls the daily seed at HKT midnight", () => {
    expect(hongKongDateKey(new Date("2026-11-27T15:59:00Z"))).toBe("2026-11-27");
    expect(hongKongDateKey(new Date("2026-11-27T16:00:01Z"))).toBe("2026-11-28");
  });

  it("gives a different seed per day", () => {
    expect(dailySeed("2026-11-27")).not.toBe(dailySeed("2026-11-28"));
  });
});

describe("scoring", () => {
  it("doubles points in time attack", () => {
    const bun = getPlushie("pineapple-bun");
    expect(prizePoints(bun, "attack")).toBe(bun.points * 2);
    expect(prizePoints(bun, "classic")).toBe(bun.points);
  });

  it("makes the secret prize worth the effort", () => {
    const secret = PLUSHIES.find((p) => p.rarity === "secret")!;
    const commons = PLUSHIES.filter((p) => p.rarity === "common");
    for (const common of commons) expect(secret.points).toBeGreaterThan(common.points * 5);
  });
});
