import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { PlushieDef } from "../plushies";

/**
 * Procedural plushies. Every prize is made of primitives — no models, no
 * textures — but shaped so it reads instantly as the Hong Kong thing it is.
 * Front of each prize faces +Z (toward the player).
 */

const TAU = Math.PI * 2;

interface MatOptions {
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  flat?: boolean;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

export function plushieMaterial(color: string, options: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = [
    color,
    options.rough ?? 0.86,
    options.metal ?? 0.02,
    options.emissive ?? "-",
    options.emissiveIntensity ?? 0,
    options.opacity ?? 1,
    options.flat ? 1 : 0,
  ].join("|");
  const cached = materialCache.get(key);
  if (cached) return cached;
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.rough ?? 0.86,
    metalness: options.metal ?? 0.02,
    emissive: new THREE.Color(options.emissive ?? "#000000"),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: (options.opacity ?? 1) < 1,
    opacity: options.opacity ?? 1,
    flatShading: options.flat ?? false,
  });
  materialCache.set(key, material);
  return material;
}

function piece(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sphere(r: number, color: string, opts: MatOptions = {}, widthSeg = 22, heightSeg = 16): THREE.Mesh {
  return piece(new THREE.SphereGeometry(r, widthSeg, heightSeg), plushieMaterial(color, opts));
}

function box(w: number, h: number, d: number, color: string, radius = 0, opts: MatOptions = {}): THREE.Mesh {
  const geometry =
    radius > 0 ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d);
  return piece(geometry, plushieMaterial(color, opts));
}

function cylinder(
  rTop: number,
  rBottom: number,
  height: number,
  color: string,
  opts: MatOptions = {},
  segments = 24,
  open = false,
): THREE.Mesh {
  return piece(
    new THREE.CylinderGeometry(rTop, rBottom, height, segments, 1, open),
    plushieMaterial(color, opts),
  );
}

function torus(
  radius: number,
  tube: number,
  color: string,
  opts: MatOptions = {},
  arc = TAU,
): THREE.Mesh {
  return piece(new THREE.TorusGeometry(radius, tube, 10, 28, arc), plushieMaterial(color, opts));
}

/** Cute face: two eyes, a little smile, optional blush. Faces +Z. */
function addFace(
  group: THREE.Group,
  y: number,
  z: number,
  spread: number,
  eyeSize: number,
  opts: { blush?: string } = {},
): void {
  const eyeMat = plushieMaterial("#241a2b", { rough: 0.55 });
  const hlMat = plushieMaterial("#ffffff", { rough: 0.3, emissive: "#ffffff", emissiveIntensity: 0.15 });
  for (const dir of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 12, 10), eyeMat);
    eye.position.set(dir * spread, y, z);
    eye.scale.set(1, 1.15, 0.65);
    group.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.34, 8, 8), hlMat);
    glint.position.set(dir * spread + eyeSize * 0.25, y + eyeSize * 0.35, z + eyeSize * 0.34);
    group.add(glint);
  }
  const smile = torus(eyeSize * 1.5, eyeSize * 0.22, "#241a2b", { rough: 0.6 }, Math.PI);
  smile.position.set(0, y - eyeSize * 1.5, z + 0.2);
  smile.rotation.z = Math.PI;
  group.add(smile);
  if (opts.blush) {
    const blushMat = plushieMaterial(opts.blush, { rough: 1, opacity: 0.75 });
    for (const dir of [-1, 1]) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(eyeSize * 1.15, 12), blushMat);
      dot.position.set(dir * (spread + eyeSize * 2.1), y - eyeSize * 0.6, z + 0.1);
      dot.scale.set(1, 0.7, 1);
      group.add(dot);
    }
  }
}

function addSphereCluster(
  group: THREE.Group,
  points: Array<[number, number, number]>,
  radius: number,
  color: string,
  opts: MatOptions = {},
): void {
  for (const [x, y, z] of points) {
    const dot = sphere(radius, color, opts, 10, 8);
    dot.position.set(x, y, z);
    group.add(dot);
  }
}

/* ------------------------------------------------------------------ *
 * Individual prizes
 * ------------------------------------------------------------------ */

function pineappleBun(def: PlushieDef, golden = false): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const main = golden ? "#f3c24a" : def.palette.main;
  const accent = golden ? "#fff0b0" : def.palette.accent;

  const body = sphere(r, main, { rough: 0.95 }, 28, 20);
  body.scale.set(1, 0.72, 1);
  body.position.y = r * 0.36;
  group.add(body);

  // criss-cross sugar crust
  const crustMat = { rough: 0.75, emissive: golden ? "#ffcf5c" : undefined, emissiveIntensity: golden ? 0.35 : 0 };
  for (let i = -1; i <= 1; i += 1) {
    const lineZ = piece(
      new THREE.BoxGeometry(r * 1.5, r * 0.06, r * 0.1),
      plushieMaterial(accent, crustMat),
    );
    const t = i * 0.46;
    lineZ.position.set(0, r * (0.67 - Math.abs(t) * 0.16), t * r);
    lineZ.rotation.x = -t * 0.5;
    group.add(lineZ);

    const lineX = piece(
      new THREE.BoxGeometry(r * 0.1, r * 0.06, r * 1.5),
      plushieMaterial(accent, crustMat),
    );
    lineX.position.set(t * r, r * (0.67 - Math.abs(t) * 0.16), 0);
    lineX.rotation.z = t * 0.5;
    group.add(lineX);
  }

  addSphereCluster(
    group,
    [
      [-r * 0.35, r * 0.82, r * 0.3],
      [r * 0.2, r * 0.86, -r * 0.25],
      [r * 0.45, r * 0.74, r * 0.42],
      [-r * 0.1, r * 0.8, -r * 0.5],
    ],
    r * 0.035,
    "#fff4d2",
    { rough: 0.5 },
  );

  addFace(group, r * 0.32, r * 0.92, r * 0.26, r * 0.075, { blush: "#f18d9e" });

  if (golden) {
    const crown = new THREE.Group();
    const band = cylinder(r * 0.34, r * 0.36, r * 0.16, "#ffd45e", {
      metal: 0.85,
      rough: 0.25,
      emissive: "#ffb700",
      emissiveIntensity: 0.35,
    });
    crown.add(band);
    for (let i = 0; i < 5; i += 1) {
      const spike = piece(
        new THREE.ConeGeometry(r * 0.08, r * 0.26, 8),
        plushieMaterial("#ffe27a", { metal: 0.8, rough: 0.25, emissive: "#ffb700", emissiveIntensity: 0.4 }),
      );
      const a = (i / 5) * TAU;
      spike.position.set(Math.cos(a) * r * 0.32, r * 0.2, Math.sin(a) * r * 0.32);
      crown.add(spike);
    }
    crown.position.set(0, r * 1.02, 0);
    crown.rotation.y = 0.3;
    group.add(crown);
  }

  return group;
}

function eggTart(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const crust = cylinder(r, r * 0.82, r * 0.66, def.palette.main, { rough: 0.95 });
  crust.position.y = r * 0.33;
  group.add(crust);

  // fluted pastry edge
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    const flute = sphere(r * 0.14, def.palette.main, { rough: 0.95 }, 10, 8);
    flute.position.set(Math.cos(a) * r * 0.95, r * 0.62, Math.sin(a) * r * 0.95);
    flute.scale.set(1, 1.15, 1);
    group.add(flute);
  }

  const custard = cylinder(r * 0.8, r * 0.74, r * 0.14, def.palette.accent, {
    rough: 0.42,
    emissive: "#c98a00",
    emissiveIntensity: 0.12,
  });
  custard.position.y = r * 0.68;
  group.add(custard);

  addSphereCluster(
    group,
    [
      [-r * 0.28, r * 0.75, r * 0.2],
      [r * 0.3, r * 0.75, -r * 0.12],
      [r * 0.05, r * 0.75, -r * 0.42],
    ],
    r * 0.07,
    "#8a4a12",
    { rough: 0.4 },
  );

  addFace(group, r * 0.38, r * 0.9, r * 0.24, r * 0.07, { blush: "#ef9a86" });
  return group;
}

function milkTea(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const cup = cylinder(r * 0.82, r * 0.66, r * 1.45, def.palette.accent, { rough: 0.55 });
  cup.position.y = r * 0.75;
  group.add(cup);

  const tea = cylinder(r * 0.78, r * 0.78, r * 0.1, def.palette.main, { rough: 0.5 });
  tea.position.y = r * 1.45;
  group.add(tea);

  const lid = torus(r * 0.8, r * 0.055, def.palette.detail, { rough: 0.4 });
  lid.rotation.x = Math.PI / 2;
  lid.position.y = r * 1.46;
  group.add(lid);

  const band = cylinder(r * 0.79, r * 0.75, r * 0.34, "#f6efe2", { rough: 0.9 });
  band.position.y = r * 0.78;
  group.add(band);

  const straw = cylinder(r * 0.075, r * 0.075, r * 1.5, "#ff7aa8", { rough: 0.4 });
  straw.position.set(r * 0.34, r * 1.6, 0);
  straw.rotation.z = -0.36;
  group.add(straw);

  const handle = torus(r * 0.34, r * 0.075, def.palette.accent, { rough: 0.5 }, Math.PI * 1.25);
  handle.position.set(-r * 0.78, r * 0.78, 0);
  handle.rotation.y = Math.PI / 2;
  group.add(handle);

  addFace(group, r * 0.72, r * 0.8, r * 0.22, r * 0.065, { blush: "#f2a1a1" });
  return group;
}

function tram(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const body = box(r * 1.6, r * 0.8, r * 1.1, def.palette.main, r * 0.1, { rough: 0.5, metal: 0.25 });
  body.position.y = r * 0.62;
  group.add(body);

  const roof = box(r * 1.62, r * 0.16, r * 1.12, def.palette.accent, r * 0.06, { rough: 0.5 });
  roof.position.y = r * 1.06;
  group.add(roof);

  const lowerRoof = box(r * 1.58, r * 0.06, r * 1.08, def.palette.detail, r * 0.03);
  lowerRoof.position.y = r * 1.16;
  group.add(lowerRoof);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const win = box(r * 0.36, r * 0.26, r * 0.04, "#20303a", r * 0.03, {
        rough: 0.18,
        metal: 0.35,
        emissive: "#8fd8ff",
        emissiveIntensity: 0.14,
      });
      win.position.set((i - 1) * r * 0.46, r * 0.74, side * r * 0.56);
      group.add(win);
    }
  }

  const windshield = box(r * 1.2, r * 0.3, r * 0.05, "#20303a", r * 0.04, {
    rough: 0.15,
    metal: 0.3,
    emissive: "#9edcff",
    emissiveIntensity: 0.18,
  });
  windshield.position.set(0, r * 0.78, r * 0.56);
  group.add(windshield);

  const bumper = box(r * 1.62, r * 0.1, r * 1.12, "#1b1b25", r * 0.04);
  bumper.position.y = r * 0.24;
  group.add(bumper);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = cylinder(r * 0.14, r * 0.14, r * 0.08, "#15151c", { rough: 0.8 }, 16);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * r * 0.66, r * 0.22, sz * r * 0.42);
      group.add(wheel);
    }
  }

  const pole = cylinder(r * 0.03, r * 0.03, r * 0.5, "#c9c9d6", { metal: 0.7, rough: 0.3 }, 8);
  pole.position.set(0, r * 1.42, -r * 0.2);
  pole.rotation.x = 0.35;
  group.add(pole);

  const lamp = sphere(r * 0.09, "#fff2c4", { emissive: "#ffdf8a", emissiveIntensity: 1.1 }, 12, 10);
  lamp.position.set(0, r * 1.66, -r * 0.32);
  group.add(lamp);

  addFace(group, r * 0.78, r * 0.6, r * 0.2, r * 0.055);
  return group;
}

function minibus(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const body = box(r * 1.7, r * 0.78, r * 1.05, def.palette.main, r * 0.14, {
    rough: 0.4,
    metal: 0.2,
  });
  body.position.y = r * 0.62;
  group.add(body);

  const roof = box(r * 1.68, r * 0.12, r * 1.03, def.palette.accent, r * 0.05, { rough: 0.55 });
  roof.position.y = r * 1.02;
  group.add(roof);

  const stripe = box(r * 1.71, r * 0.1, r * 1.06, "#f6e3c0", r * 0.03, { rough: 0.6 });
  stripe.position.y = r * 0.5;
  group.add(stripe);

  for (const side of [-1, 1]) {
    const win = box(r * 0.9, r * 0.26, r * 0.04, "#223038", r * 0.03, {
      rough: 0.16,
      metal: 0.3,
      emissive: "#9ed8ff",
      emissiveIntensity: 0.16,
    });
    win.position.set(-r * 0.05, r * 0.78, side * r * 0.535);
    group.add(win);
  }

  const windshield = box(r * 1.2, r * 0.3, r * 0.05, "#223038", r * 0.04, {
    rough: 0.15,
    metal: 0.3,
    emissive: "#9ed8ff",
    emissiveIntensity: 0.18,
  });
  windshield.position.set(0, r * 0.8, r * 0.535);
  group.add(windshield);

  const routeBox = box(r * 0.5, r * 0.14, r * 0.04, "#fff8e6", r * 0.02, {
    emissive: "#ffd98a",
    emissiveIntensity: 0.35,
  });
  routeBox.position.set(0, r * 0.98, r * 0.54);
  group.add(routeBox);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = cylinder(r * 0.15, r * 0.15, r * 0.09, "#15151c", { rough: 0.8 }, 16);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * r * 0.6, r * 0.24, sz * r * 0.4);
      group.add(wheel);
    }
  }

  addFace(group, r * 0.8, r * 0.56, r * 0.22, r * 0.055);
  return group;
}

function luckyCat(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const body = sphere(r * 0.82, def.palette.main, { rough: 0.95 }, 26, 20);
  body.scale.set(1, 1.05, 0.92);
  body.position.y = r * 0.82;
  group.add(body);

  const head = sphere(r * 0.62, def.palette.main, { rough: 0.95 }, 26, 20);
  head.position.y = r * 1.62;
  group.add(head);

  for (const side of [-1, 1]) {
    const ear = piece(new THREE.ConeGeometry(r * 0.2, r * 0.34, 14), plushieMaterial(def.palette.main, { rough: 0.95 }));
    ear.position.set(side * r * 0.38, r * 2.06, 0);
    ear.rotation.z = side * 0.22;
    group.add(ear);
    const inner = piece(new THREE.ConeGeometry(r * 0.1, r * 0.18, 12), plushieMaterial("#f6b3c0", { rough: 0.9 }));
    inner.position.set(side * r * 0.38, r * 2.06, r * 0.06);
    inner.rotation.z = side * 0.22;
    group.add(inner);
  }

  const collar = torus(r * 0.52, r * 0.07, def.palette.detail, { rough: 0.6 });
  collar.rotation.x = Math.PI / 2;
  collar.position.y = r * 1.2;
  group.add(collar);

  const bell = sphere(r * 0.11, def.palette.accent, { metal: 0.7, rough: 0.3, emissive: "#a86b00", emissiveIntensity: 0.2 }, 14, 12);
  bell.position.set(0, r * 1.17, r * 0.54);
  group.add(bell);

  const coin = cylinder(r * 0.32, r * 0.32, r * 0.09, def.palette.accent, { metal: 0.75, rough: 0.28 });
  coin.rotation.x = Math.PI / 2;
  coin.position.set(0, r * 0.86, r * 0.72);
  group.add(coin);

  const pawArm = cylinder(r * 0.11, r * 0.13, r * 0.62, def.palette.main, { rough: 0.95 }, 14);
  pawArm.position.set(r * 0.72, r * 1.42, r * 0.1);
  pawArm.rotation.z = -0.5;
  group.add(pawArm);
  const paw = sphere(r * 0.19, def.palette.main, { rough: 0.95 }, 16, 12);
  paw.position.set(r * 0.98, r * 1.72, r * 0.12);
  group.add(paw);

  const leftArm = cylinder(r * 0.11, r * 0.13, r * 0.5, def.palette.main, { rough: 0.95 }, 14);
  leftArm.position.set(-r * 0.66, r * 0.86, r * 0.1);
  leftArm.rotation.z = 0.35;
  group.add(leftArm);

  addFace(group, r * 1.62, r * 0.55, r * 0.24, r * 0.075, { blush: "#f7b2b8" });

  // whiskers
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i += 1) {
      const whisker = piece(new THREE.BoxGeometry(r * 0.34, r * 0.02, r * 0.02), plushieMaterial("#8b7a6a", { rough: 0.7 }));
      whisker.position.set(side * r * 0.55, r * (1.5 - i * 0.12), r * 0.5);
      whisker.rotation.z = side * (i === 0 ? 0.18 : -0.12);
      group.add(whisker);
    }
  }

  return group;
}

function fishballs(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const stick = cylinder(r * 0.06, r * 0.06, r * 2.1, "#e2c79a", { rough: 0.85 }, 10);
  stick.position.y = r * 1.05;
  group.add(stick);

  const handle = cylinder(r * 0.09, r * 0.09, r * 0.4, "#b98c52", { rough: 0.9 }, 10);
  handle.position.y = r * 0.16;
  group.add(handle);

  for (let i = 0; i < 5; i += 1) {
    const ball = sphere(r * 0.42, def.palette.main, { rough: 0.72 }, 18, 14);
    ball.position.set(0, r * (0.5 + i * 0.34), 0);
    ball.scale.set(1, 0.94, 1);
    group.add(ball);
    const shine = sphere(r * 0.14, def.palette.accent, { rough: 0.3, emissive: "#8a5a10", emissiveIntensity: 0.15 }, 10, 8);
    shine.position.set(r * 0.16, r * (0.5 + i * 0.34) + r * 0.14, r * 0.22);
    group.add(shine);
  }

  addFace(group, r * 1.34, r * 0.36, r * 0.14, r * 0.05);
  return group;
}

function siuMai(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const wrapper = cylinder(r * 0.9, r * 0.66, r * 0.9, def.palette.main, { rough: 0.92, flat: true }, 18, true);
  wrapper.position.y = r * 0.48;
  group.add(wrapper);

  const base = cylinder(r * 0.66, r * 0.66, r * 0.06, def.palette.main, { rough: 0.95 }, 18);
  base.position.y = r * 0.2;
  group.add(base);

  const rim = torus(r * 0.88, r * 0.07, def.palette.main, { rough: 0.9 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = r * 0.9;
  group.add(rim);

  const filling = sphere(r * 0.56, def.palette.accent, { rough: 0.8 }, 20, 14);
  filling.scale.set(1, 0.55, 1);
  filling.position.y = r * 0.94;
  group.add(filling);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    const roe = sphere(r * 0.075, def.palette.detail, { rough: 0.35, emissive: "#7a1f0d", emissiveIntensity: 0.2 }, 10, 8);
    roe.position.set(Math.cos(a) * r * 0.26, r * 1.02, Math.sin(a) * r * 0.26);
    group.add(roe);
  }

  addFace(group, r * 0.5, r * 0.8, r * 0.22, r * 0.055);
  return group;
}

function junkBoat(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const hull = box(r * 1.5, r * 0.34, r * 0.68, def.palette.main, r * 0.12, { rough: 0.85 });
  hull.position.y = r * 0.36;
  group.add(hull);

  const deck = box(r * 1.34, r * 0.06, r * 0.56, def.palette.detail, r * 0.03);
  deck.position.y = r * 0.54;
  group.add(deck);

  const bow = piece(new THREE.ConeGeometry(r * 0.34, r * 0.42, 4), plushieMaterial(def.palette.main, { rough: 0.85 }));
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.5);
  bow.position.set(r * 0.72, r * 0.36, 0);
  group.add(bow);

  const mast = cylinder(r * 0.045, r * 0.045, r * 1.5, "#5d3a22", { rough: 0.9 }, 8);
  mast.position.set(-r * 0.06, r * 1.2, 0);
  group.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(r * 0.72, 0.06);
  sailShape.lineTo(0, r * 0.9);
  sailShape.lineTo(0, 0);
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(def.palette.accent),
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.castShadow = true;
  sail.position.set(-r * 0.04, r * 0.9, 0);
  sail.rotation.y = 0.12;
  group.add(sail);

  const sail2 = new THREE.Mesh(sailGeo.clone(), sailMat);
  sail2.castShadow = true;
  sail2.scale.set(0.72, 0.72, 1);
  sail2.position.set(-r * 0.1, r * 0.7, -r * 0.12);
  sail2.rotation.y = -0.14;
  group.add(sail2);

  addFace(group, r * 0.4, r * 0.36, r * 0.2, r * 0.05);
  return group;
}

function neonBear(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const body = sphere(r * 0.78, def.palette.main, { rough: 0.7 }, 26, 20);
  body.position.y = r * 0.86;
  group.add(body);

  const head = sphere(r * 0.52, def.palette.main, { rough: 0.7 }, 26, 20);
  head.position.y = r * 1.62;
  group.add(head);

  for (const side of [-1, 1]) {
    const ear = sphere(r * 0.2, def.palette.main, { rough: 0.7 }, 16, 12);
    ear.position.set(side * r * 0.4, r * 1.98, 0);
    group.add(ear);
    const inner = torus(r * 0.12, r * 0.03, def.palette.detail, {
      emissive: def.palette.detail,
      emissiveIntensity: 1.4,
      rough: 0.4,
    }, TAU);
    inner.position.set(side * r * 0.4, r * 1.98, r * 0.19);
    group.add(inner);
  }

  const muzzle = sphere(r * 0.22, "#f7ecff", { rough: 0.8 }, 16, 12);
  muzzle.scale.set(1.2, 0.85, 0.7);
  muzzle.position.set(0, r * 1.5, r * 0.44);
  group.add(muzzle);

  const nose = sphere(r * 0.07, "#2a1a3a", { rough: 0.4 }, 10, 8);
  nose.position.set(0, r * 1.56, r * 0.55);
  group.add(nose);

  addFace(group, r * 1.66, r * 0.45, r * 0.2, r * 0.065, { blush: "#ff9ad0" });

  const ring = torus(r * 0.6, r * 0.05, def.palette.accent, {
    emissive: def.palette.accent,
    emissiveIntensity: 1.6,
    rough: 0.4,
  });
  ring.position.set(0, r * 0.95, 0);
  ring.rotation.x = 0.35;
  group.add(ring);

  const halo = torus(r * 0.3, r * 0.035, def.palette.detail, {
    emissive: def.palette.detail,
    emissiveIntensity: 1.8,
    rough: 0.4,
  });
  halo.position.set(0, r * 2.22, 0);
  halo.rotation.x = Math.PI / 2;
  group.add(halo);

  for (const side of [-1, 1]) {
    const arm = sphere(r * 0.2, def.palette.main, { rough: 0.7 }, 14, 12);
    arm.position.set(side * r * 0.72, r * 0.92, r * 0.1);
    group.add(arm);
    const foot = sphere(r * 0.24, def.palette.main, { rough: 0.7 }, 14, 12);
    foot.scale.set(1, 0.7, 1.2);
    foot.position.set(side * r * 0.32, r * 0.16, r * 0.12);
    group.add(foot);
  }

  return group;
}

function dimSumSteamer(def: PlushieDef): THREE.Group {
  const r = def.radius;
  const group = new THREE.Group();
  const base = cylinder(r * 0.95, r * 0.88, r * 0.55, def.palette.main, { rough: 0.92 }, 26);
  base.position.y = r * 0.32;
  group.add(base);

  for (const y of [0.14, 0.5]) {
    const band = torus(r * 0.93, r * 0.045, def.palette.detail, { rough: 0.8 });
    band.rotation.x = Math.PI / 2;
    band.position.y = r * y;
    group.add(band);
  }

  const lid = cylinder(r * 1.0, r * 0.96, r * 0.22, def.palette.accent, { rough: 0.9 }, 26);
  lid.position.y = r * 0.68;
  group.add(lid);

  const dome = sphere(r * 0.9, def.palette.accent, { rough: 0.9 }, 24, 12);
  dome.scale.set(1, 0.34, 1);
  dome.position.y = r * 0.76;
  group.add(dome);

  const knob = cylinder(r * 0.16, r * 0.2, r * 0.14, def.palette.detail, { rough: 0.8 }, 14);
  knob.position.y = r * 1.02;
  group.add(knob);

  addFace(group, r * 0.3, r * 0.9, r * 0.22, r * 0.055);
  return group;
}

/* ------------------------------------------------------------------ */

const BUILDERS: Record<string, (def: PlushieDef) => THREE.Group> = {
  "pineapple-bun": (def) => pineappleBun(def),
  "egg-tart": eggTart,
  "milk-tea": milkTea,
  tram,
  minibus,
  "lucky-cat": luckyCat,
  fishballs,
  "siu-mai": siuMai,
  "junk-boat": junkBoat,
  "neon-bear": neonBear,
  "dim-sum": dimSumSteamer,
  "golden-bun": (def) => pineappleBun(def, true),
};

export function buildPlushie(def: PlushieDef): THREE.Group {
  const builder = BUILDERS[def.id] ?? ((d: PlushieDef) => pineappleBun(d));
  const group = builder(def);
  group.name = `plushie:${def.id}`;
  group.userData = { plushieId: def.id, height: def.height, radius: def.radius };
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return group;
}

/** Free all geometry owned by a built prize (materials are shared and cached). */
export function disposePlushie(group: THREE.Group): void {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
    }
  });
}
