import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ThemeId } from "../gameConfig";

/**
 * The cabinet itself: glass, frame, marquee, LEDs, prize chute and the
 * 3-prong mechanical claw. Everything is procedural and themed.
 */

export interface MachinePalette {
  body: string;
  bodyDark: string;
  frame: string;
  trim: string;
  glass: string;
  neonA: string;
  neonB: string;
  neonC: string;
  matA: string;
  matB: string;
  matLine: string;
  backdropTop: string;
  backdropBottom: string;
  floor: string;
  haze: string;
}

export function paletteFor(theme: ThemeId): MachinePalette {
  if (theme === "pastel") {
    return {
      body: "#fff4e4",
      bodyDark: "#f0d9c6",
      frame: "#ffcdb8",
      trim: "#7fcec2",
      glass: "#dff4ff",
      neonA: "#ff8ab5",
      neonB: "#63d3c6",
      neonC: "#a08bf0",
      matA: "#fff6ea",
      matB: "#ffe6ef",
      matLine: "rgba(120, 90, 110, 0.18)",
      backdropTop: "#ffe9f0",
      backdropBottom: "#fdf3e3",
      floor: "#f4e3d4",
      haze: "#ffffff",
    };
  }
  return {
    body: "#1a1030",
    bodyDark: "#0c0718",
    frame: "#2a1a4a",
    trim: "#6f4bb8",
    glass: "#8ee9ff",
    neonA: "#ff2d95",
    neonB: "#21e6ff",
    neonC: "#b14bff",
    matA: "#160c2a",
    matB: "#241040",
    matLine: "rgba(120, 220, 255, 0.22)",
    backdropTop: "#0a0618",
    backdropBottom: "#1b0b2e",
    floor: "#08040f",
    haze: "#7f4bff",
  };
}

const W = 176;
const D = 132;
const FLOOR_Y = 22;
const GLASS_TOP = 170;
const HEAD_REST_Y = 118;

/* ---------------- canvas textures ---------------- */

function makeMatTexture(p: MachinePalette): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 720;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(512, 360, 40, 512, 360, 620);
  grad.addColorStop(0, p.matA);
  grad.addColorStop(1, p.matB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 720);

  // subtle arcade grid
  ctx.strokeStyle = p.matLine;
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 720);
    ctx.stroke();
  }
  for (let y = 0; y <= 720; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // painted mat artwork
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = p.neonB;
  ctx.font = '900 120px "Noto Sans HK", "PingFang HK", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("CLAW", 512, 300);
  ctx.fillStyle = p.neonA;
  ctx.fillText("MASTER", 512, 420);
  ctx.restore();

  // the prize hole (front-left of the texture)
  const holeX = 118;
  const holeY = 500;
  const holeW = 210;
  const holeH = 150;
  ctx.fillStyle = "rgba(0,0,0,0.88)";
  ctx.beginPath();
  ctx.roundRect(holeX, holeY, holeW, holeH, 22);
  ctx.fill();
  ctx.strokeStyle = p.neonA;
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.roundRect(holeX + 8, holeY + 8, holeW - 16, holeH - 16, 16);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = p.neonA;
  ctx.font = 'bold 34px "Noto Sans HK", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("獎品", holeX + holeW / 2, holeY + 74);
  ctx.fillText("PRIZE", holeX + holeW / 2, holeY + 112);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMarqueeTexture(p: MachinePalette, light: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 220;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, p.bodyDark);
  grad.addColorStop(0.55, p.body);
  grad.addColorStop(1, p.bodyDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 220);

  ctx.textAlign = "center";
  ctx.shadowColor = p.neonA;
  ctx.shadowBlur = light ? 18 : 42;
  ctx.fillStyle = light ? "#3b2438" : "#ffffff";
  ctx.font = "900 86px Orbitron, sans-serif";
  ctx.fillText("CLAWMASTER", 512, 112);

  ctx.shadowColor = p.neonB;
  ctx.shadowBlur = light ? 12 : 26;
  ctx.fillStyle = light ? "#c2557f" : p.neonB;
  ctx.font = 'bold 40px "Noto Sans HK", sans-serif';
  ctx.fillText("香 港 夾 公 仔 大 師", 512, 176);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeBackdropTexture(p: MachinePalette): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, p.backdropTop);
  grad.addColorStop(1, p.backdropBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // soft neon glows painted into the wall
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  glow(120, 180, 200, p.neonA, 0.5);
  glow(400, 300, 220, p.neonB, 0.42);
  glow(260, 420, 260, p.neonC, 0.4);

  // arcade rays
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = p.neonB;
  for (let i = 0; i < 24; i += 1) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(256 + Math.cos((i / 24) * Math.PI * 2) * 500, 256 + Math.sin((i / 24) * Math.PI * 2) * 500);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackboardTexture(p: MachinePalette): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 660;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 660);
  grad.addColorStop(0, p.bodyDark);
  grad.addColorStop(0.55, p.body);
  grad.addColorStop(1, p.bodyDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 660);

  // huge neon ring behind the claw
  ctx.strokeStyle = p.neonC;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(384, 300, 210, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = p.neonB;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(384, 300, 258, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // wordmark
  ctx.textAlign = "center";
  ctx.fillStyle = p.neonB;
  ctx.globalAlpha = 0.5;
  ctx.font = 'bold 30px "Noto Sans HK", sans-serif';
  ctx.fillText("香 港 · 夾 公 仔", 384, 92);
  ctx.globalAlpha = 1;

  // Victoria Harbour skyline silhouette
  let x = 0;
  let seed = 7;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  while (x < 768) {
    const w = 26 + rnd() * 52;
    const h = 70 + rnd() * 170;
    ctx.fillStyle = p.bodyDark;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x, 660 - h, w, h);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = rnd() > 0.5 ? p.neonA : p.neonB;
    for (let wy = 660 - h + 12; wy < 640; wy += 22) {
      for (let wx = x + 7; wx < x + w - 6; wx += 16) {
        if (rnd() > 0.55) ctx.fillRect(wx, wy, 4, 6);
      }
    }
    ctx.globalAlpha = 1;
    x += w + 6;
  }

  // warm glow along the harbour line
  const glow = ctx.createLinearGradient(0, 520, 0, 660);
  glow.addColorStop(0, "transparent");
  glow.addColorStop(1, p.neonA);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 520, 768, 140);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeFloorTexture(p: MachinePalette): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = p.floor;
  ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createRadialGradient(256, 300, 20, 256, 300, 260);
  g.addColorStop(0, p.haze);
  g.addColorStop(0.45, p.floor);
  g.addColorStop(1, "transparent");
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------- machine ---------------- */

export interface ClawRig {
  /** moves along Z */
  beam: THREE.Group;
  /** moves along X */
  carriage: THREE.Group;
  cable: THREE.Mesh;
  head: THREE.Group;
  prongs: THREE.Group[];
}

export interface Machine {
  root: THREE.Group;
  claw: ClawRig;
  setTheme: (theme: ThemeId) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

export function buildMachine(theme: ThemeId): Machine {
  const palette = paletteFor(theme);
  let isDisposed = false;
  const root = new THREE.Group();
  root.name = "machine";

  const mats: Record<string, THREE.MeshStandardMaterial> = {
    body: new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.62, metalness: 0.22 }),
    bodyDark: new THREE.MeshStandardMaterial({ color: palette.bodyDark, roughness: 0.5, metalness: 0.4 }),
    frame: new THREE.MeshStandardMaterial({ color: palette.frame, roughness: 0.35, metalness: 0.65 }),
    trim: new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.3, metalness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: "#b9bfd1", roughness: 0.28, metalness: 0.9 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: "#2a2b38", roughness: 0.45, metalness: 0.8 }),
    neonA: new THREE.MeshStandardMaterial({
      color: palette.neonA,
      emissive: new THREE.Color(palette.neonA),
      emissiveIntensity: 1.8,
      roughness: 0.4,
    }),
    neonB: new THREE.MeshStandardMaterial({
      color: palette.neonB,
      emissive: new THREE.Color(palette.neonB),
      emissiveIntensity: 1.8,
      roughness: 0.4,
    }),
    neonC: new THREE.MeshStandardMaterial({
      color: palette.neonC,
      emissive: new THREE.Color(palette.neonC),
      emissiveIntensity: 1.5,
      roughness: 0.4,
    }),
    neonASoft: new THREE.MeshStandardMaterial({
      color: palette.neonA,
      emissive: new THREE.Color(palette.neonA),
      emissiveIntensity: 0.55,
      roughness: 0.5,
    }),
  };

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.glass),
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    opacity: theme === "pastel" ? 0.14 : 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  /* plinth + cabinet shell */
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(W + 10, FLOOR_Y, D + 10, 3, 3), mats.bodyDark);
  plinth.position.y = FLOOR_Y / 2;
  plinth.receiveShadow = true;
  root.add(plinth);

  // neon skirt: four thin bars so the play floor stays visible
  for (const [bw, bd, bx, bz] of [
    [W + 6, 2.6, 0, (D + 6) / 2],
    [W + 6, 2.6, 0, -(D + 6) / 2],
    [2.6, D + 6, (W + 6) / 2, 0],
    [2.6, D + 6, -(W + 6) / 2, 0],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.2, bd), mats.neonASoft);
    bar.position.set(bx, FLOOR_Y + 0.4, bz);
    root.add(bar);
  }

  const matTex = makeMatTexture(palette);
  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 8, D - 8),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.88, metalness: 0.04 }),
  );
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = FLOOR_Y + 1.9;
  mat.receiveShadow = true;
  root.add(mat);

  const matBody = new THREE.Mesh(new THREE.BoxGeometry(W - 6, 2, D - 6), mats.bodyDark);
  matBody.position.y = FLOOR_Y + 0.5;
  matBody.receiveShadow = true;
  root.add(matBody);

  // prize chute: recessed box, guide walls and a front prize door
  const chuteX = -47;
  const chuteZ = 41;
  const chute = new THREE.Mesh(new THREE.BoxGeometry(42, 6, 24), mats.bodyDark);
  chute.position.set(chuteX, FLOOR_Y - 1.9, chuteZ);
  root.add(chute);
  for (const [bw, bd, bx, bz] of [
    [50, 2, 0, 15],
    [50, 2, 0, -15],
    [2, 30, -25, 0],
    [2, 30, 25, 0],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.4, bd), mats.neonA);
    bar.position.set(chuteX + bx, FLOOR_Y + 2.1, chuteZ + bz);
    root.add(bar);
  }

  const flap = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 20),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(theme === "pastel" ? "#cdefff" : "#9be9ff"),
      transparent: true,
      opacity: 0.38,
      roughness: 0.1,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
  );
  flap.position.set(chuteX, FLOOR_Y + 8, chuteZ + 12.4);
  flap.rotation.x = -0.42;
  root.add(flap);

  // prize door on the plinth front
  const door = new THREE.Mesh(new RoundedBoxGeometry(52, 26, 6, 3, 2), mats.bodyDark);
  door.position.set(chuteX, 14, D / 2 + 3);
  root.add(door);
  const doorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(44, 2.4, 1),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.neonB),
      emissive: new THREE.Color(palette.neonB),
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
  );
  doorGlow.position.set(chuteX, 24, D / 2 + 6.4);
  root.add(doorGlow);

  /* rear wall + side walls */
  const rear = new THREE.Mesh(new THREE.BoxGeometry(W - 2, GLASS_TOP - FLOOR_Y, 5), mats.body);
  rear.position.set(0, (GLASS_TOP + FLOOR_Y) / 2, -D / 2 + 3);
  rear.receiveShadow = true;
  root.add(rear);

  let backboardTex = makeBackboardTexture(palette);
  const backboard = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 16, GLASS_TOP - FLOOR_Y - 8),
    new THREE.MeshBasicMaterial({ map: backboardTex, toneMapped: false }),
  );
  backboard.position.set(0, (GLASS_TOP + FLOOR_Y) / 2, -D / 2 + 5.6);
  root.add(backboard);

  /* corner posts + top frame */
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new RoundedBoxGeometry(9, GLASS_TOP - FLOOR_Y + 10, 9, 2, 2), mats.frame);
      post.position.set(sx * (W / 2 - 2), (GLASS_TOP + FLOOR_Y) / 2, sz * (D / 2 - 2));
      post.castShadow = true;
      root.add(post);
    }
  }

  const topBeam = new THREE.Mesh(new RoundedBoxGeometry(W + 8, 12, D + 8, 2, 2), mats.frame);
  topBeam.position.y = GLASS_TOP + 6;
  root.add(topBeam);

  /* glass */
  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(W - 6, GLASS_TOP - FLOOR_Y - 6), glassMat);
  glassFront.position.set(0, (GLASS_TOP + FLOOR_Y) / 2 + 2, D / 2 - 1.5);
  root.add(glassFront);

  const glassLeft = new THREE.Mesh(new THREE.PlaneGeometry(D - 10, GLASS_TOP - FLOOR_Y - 6), glassMat);
  glassLeft.rotation.y = Math.PI / 2;
  glassLeft.position.set(-(W / 2 - 1.5), (GLASS_TOP + FLOOR_Y) / 2 + 2, 0);
  root.add(glassLeft);

  const glassRight = glassLeft.clone();
  glassRight.position.x = W / 2 - 1.5;
  root.add(glassRight);

  /* marquee */
  const marqueeTex = makeMarqueeTexture(palette, theme === "pastel");
  const sideFaces: THREE.Mesh[] = [];
  const marqueeRoot = new THREE.Group();
  marqueeRoot.position.y = GLASS_TOP + 30;
  root.add(marqueeRoot);

  const marqueeBox = new THREE.Mesh(new RoundedBoxGeometry(W + 10, 42, D + 2, 3, 4), mats.bodyDark);
  marqueeRoot.add(marqueeBox);

  const marqueeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 12, 36),
    new THREE.MeshBasicMaterial({ map: marqueeTex, toneMapped: false }),
  );
  marqueeFace.position.set(0, 0, D / 2 + 1.6);
  marqueeRoot.add(marqueeFace);

  for (const side of [-1, 1]) {
    const sideFace = new THREE.Mesh(
      new THREE.PlaneGeometry(D - 6, 34),
      new THREE.MeshBasicMaterial({ map: marqueeTex, toneMapped: false }),
    );
    sideFace.position.set(side * ((W + 10) / 2 + 0.4), 0, 0);
    sideFace.rotation.y = side * (Math.PI / 2);
    marqueeRoot.add(sideFace);
    sideFaces.push(sideFace);
  }

  const leds: THREE.Mesh[] = [];
  const ledMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 26; i += 1) {
    const t = i / 25;
    const colorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(i % 2 === 0 ? palette.neonA : palette.neonB),
      emissive: new THREE.Color(i % 2 === 0 ? palette.neonA : palette.neonB),
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    ledMats.push(colorMat);
    const led = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), colorMat);
    led.position.set((t - 0.5) * (W - 8), 17.5, D / 2 + 1.4);
    marqueeRoot.add(led);
    leds.push(led);
  }

  // vertical neon tubes on the front corners
  for (const sx of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, GLASS_TOP - FLOOR_Y - 16, 10), mats.neonB);
    tube.position.set(sx * (W / 2 - 8), (GLASS_TOP + FLOOR_Y) / 2, D / 2 + 1);
    root.add(tube);
  }

  /* claw rails */
  const railMat = mats.metal;
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 12, 3, 3.4), railMat);
    rail.position.set(0, GLASS_TOP - 4, sz * (D / 2 - 26));
    rail.castShadow = true;
    root.add(rail);
  }

  const beam = new THREE.Group();
  beam.position.set(0, GLASS_TOP - 6, 8);
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(W - 14, 4.4, 5.2), mats.metal);
  beamBar.castShadow = true;
  beam.add(beamBar);
  root.add(beam);

  const carriage = new THREE.Group();
  carriage.position.set(0, -4, 0);
  beam.add(carriage);

  const carriageBox = new THREE.Mesh(new RoundedBoxGeometry(15, 13, 15, 2, 1.6), mats.darkMetal);
  carriageBox.castShadow = false;
  carriage.add(carriageBox);
  const carriageGlow = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 10), mats.neonB);
  carriageGlow.position.y = -6.4;
  carriage.add(carriageGlow);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 6), mats.metal);
  cable.position.y = -1;
  carriage.add(cable);

  // claw head, positioned in world space by the scene controller
  const head = new THREE.Group();
  head.name = "clawHead";
  root.add(head);

  const hub = new THREE.Mesh(new RoundedBoxGeometry(11, 9, 11, 2, 2), mats.darkMetal);
  hub.castShadow = false;
  head.add(hub);

  const hubGlow = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.7, 8, 24), mats.neonA);
  hubGlow.rotation.x = Math.PI / 2;
  hubGlow.position.y = -4.2;
  head.add(hubGlow);

  const prongs: THREE.Group[] = [];
  for (let i = 0; i < 3; i += 1) {
    const mount = new THREE.Group();
    mount.rotation.y = (i / 3) * Math.PI * 2;
    head.add(mount);

    const hinge = new THREE.Group();
    hinge.position.set(4.6, -4.2, 0);
    mount.add(hinge);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.95, 15, 8), mats.metal);
    upper.position.y = -7.4;
    upper.castShadow = false;
    hinge.add(upper);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mats.darkMetal);
    joint.position.y = -14.6;
    hinge.add(joint);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.6, 9, 8), mats.metal);
    lower.position.set(-2.2, -19, 0);
    lower.rotation.z = 0.55;
    lower.castShadow = false;
    hinge.add(lower);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 8), mats.neonB);
    tip.position.set(-4.3, -23.3, 0);
    tip.rotation.z = 0.55 + Math.PI;
    hinge.add(tip);

    prongs.push(hinge);
  }

  /* ceiling light panel */
  const canopy = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 24, D - 34),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme === "pastel" ? "#fffdf6" : "#cfc3ff"),
      emissive: new THREE.Color(theme === "pastel" ? "#fff6e6" : "#b9a6ff"),
      emissiveIntensity: 0.85,
      roughness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  canopy.position.y = GLASS_TOP - 1;
  canopy.rotation.x = Math.PI / 2;
  root.add(canopy);

  const canopyLight = new THREE.Mesh(new THREE.PlaneGeometry(W - 40, D - 60), mats.neonB);
  canopyLight.position.y = GLASS_TOP - 1.6;
  canopyLight.rotation.x = Math.PI / 2;
  (canopyLight.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
  root.add(canopyLight);

  const matTextures = { matTex, marqueeTex };
  let backdropTexture = makeBackdropTexture(palette);
  let floorTexture = makeFloorTexture(palette);

  // Web fonts arrive after the first paint: redraw the marquee once they do
  if (typeof document !== "undefined" && document.fonts) {
    void document.fonts.ready.then(() => {
      if (isDisposed) return;
      const fresh = makeMarqueeTexture(paletteFor(theme), theme === "pastel");
      matTextures.marqueeTex.dispose();
      matTextures.marqueeTex = fresh;
      (marqueeFace.material as THREE.MeshBasicMaterial).map = fresh;
      (marqueeFace.material as THREE.MeshBasicMaterial).needsUpdate = true;
      for (const face of sideFaces) {
        (face.material as THREE.MeshBasicMaterial).map = fresh;
        (face.material as THREE.MeshBasicMaterial).needsUpdate = true;
      }
    });
  }

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 520),
    new THREE.MeshBasicMaterial({ map: backdropTexture, toneMapped: false }),
  );
  backdrop.position.set(0, 210, -220);
  root.add(backdrop);

  const stageFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 700),
    new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.4, metalness: 0.45 }),
  );
  stageFloor.rotation.x = -Math.PI / 2;
  stageFloor.position.y = -0.6;
  stageFloor.receiveShadow = true;
  root.add(stageFloor);

  // pool of light on the arcade floor under the machine
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = 256;
  poolCanvas.height = 256;
  const pctx = poolCanvas.getContext("2d")!;
  const pgrad = pctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  pgrad.addColorStop(0, "rgba(255,255,255,0.85)");
  pgrad.addColorStop(0.55, "rgba(255,255,255,0.22)");
  pgrad.addColorStop(1, "rgba(255,255,255,0)");
  pctx.fillStyle = pgrad;
  pctx.fillRect(0, 0, 256, 256);
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 360),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color(palette.neonC),
      toneMapped: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.2;
  root.add(pool);

  const halo = new THREE.Group();
  halo.position.set(0, 210, -190);
  root.add(halo);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(120, 1.6, 8, 64), mats.neonA);
  ringA.position.set(-150, 40, 0);
  halo.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(90, 1.2, 8, 64), mats.neonB);
  ringB.position.set(160, -10, 0);
  halo.add(ringB);

  /* floating dust motes */
  const dustCount = 90;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * 260;
    dustPos[i * 3 + 1] = 30 + Math.random() * 190;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 200;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: new THREE.Color(palette.neonB),
    size: 1.4,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  root.add(dust);

  /* ---- behaviour ---- */

  const setTheme = (next: ThemeId) => {
    const p = paletteFor(next);
    mats.body.color.set(p.body);
    mats.bodyDark.color.set(p.bodyDark);
    mats.frame.color.set(p.frame);
    mats.trim.color.set(p.trim);
    (mats.neonA as THREE.MeshStandardMaterial).color.set(p.neonA);
    mats.neonA.emissive.set(p.neonA);
    mats.neonB.color.set(p.neonB);
    mats.neonB.emissive.set(p.neonB);
    mats.neonC.color.set(p.neonC);
    mats.neonC.emissive.set(p.neonC);
    mats.neonASoft.color.set(p.neonA);
    mats.neonASoft.emissive.set(p.neonA);
    (pool.material as THREE.MeshBasicMaterial).color.set(p.neonC);
    glassMat.color.set(p.glass);
    glassMat.opacity = next === "pastel" ? 0.14 : 0.1;
    dustMat.color.set(p.neonB);

    matTextures.matTex.dispose();
    matTextures.marqueeTex.dispose();
    matTextures.matTex = makeMatTexture(p);
    matTextures.marqueeTex = makeMarqueeTexture(p, next === "pastel");
    (mat.material as THREE.MeshStandardMaterial).map = matTextures.matTex;
    (mat.material as THREE.MeshStandardMaterial).needsUpdate = true;
    (marqueeFace.material as THREE.MeshBasicMaterial).map = matTextures.marqueeTex;
    (marqueeFace.material as THREE.MeshBasicMaterial).needsUpdate = true;
    for (const face of sideFaces) {
      (face.material as THREE.MeshBasicMaterial).map = matTextures.marqueeTex;
      (face.material as THREE.MeshBasicMaterial).needsUpdate = true;
    }

    backdropTexture.dispose();
    backdropTexture = makeBackdropTexture(p);
    (backdrop.material as THREE.MeshBasicMaterial).map = backdropTexture;
    (backdrop.material as THREE.MeshBasicMaterial).needsUpdate = true;

    floorTexture.dispose();
    floorTexture = makeFloorTexture(p);
    (stageFloor.material as THREE.MeshStandardMaterial).map = floorTexture;
    (stageFloor.material as THREE.MeshStandardMaterial).needsUpdate = true;

    backboardTex.dispose();
    backboardTex = makeBackboardTexture(p);
    (backboard.material as THREE.MeshBasicMaterial).map = backboardTex;
    (backboard.material as THREE.MeshBasicMaterial).needsUpdate = true;
  };

  const update = (time: number) => {
    // LED chase along the marquee
    for (let i = 0; i < ledMats.length; i += 1) {
      const phase = (time * 2.2 - i * 0.32) % (Math.PI * 2);
      ledMats[i].emissiveIntensity = 0.9 + Math.max(0, Math.sin(phase)) * 2.2;
    }
    // gentle neon breathing
    const breath = 1.15 + Math.sin(time * 1.6) * 0.25;
    mats.neonA.emissiveIntensity = breath;
    mats.neonB.emissiveIntensity = 1.25 + Math.sin(time * 1.2 + 1.4) * 0.2;
    dust.rotation.y = time * 0.02;
    dust.position.y = Math.sin(time * 0.5) * 3;
  };

  const dispose = () => {
    isDisposed = true;
    matTextures.matTex.dispose();
    matTextures.marqueeTex.dispose();
    backboardTex.dispose();
    backdropTexture.dispose();
    floorTexture.dispose();
    glassMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    poolTex.dispose();
    root.traverse((child) => {
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    });
    Object.values(mats).forEach((m) => m.dispose());
    ledMats.forEach((m) => m.dispose());
  };

  return {
    root,
    claw: { beam, carriage, cable, head, prongs },
    setTheme,
    update,
    dispose,
  };
}

export const CLAW_HEAD_REST_Y = HEAD_REST_Y;
