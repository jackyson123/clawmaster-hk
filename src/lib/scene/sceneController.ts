import * as THREE from "three";
import { FIELD, type PlacedPlushie } from "../engine";
import type { ThemeId } from "../gameConfig";
import type { ViewPreset } from "../modeTypes";
import { getPlushie } from "../plushies";
import { buildMachine, CLAW_HEAD_REST_Y, type Machine } from "./machineFactory";
import { buildPlushie, disposePlushie } from "./plushieFactory";

export interface ClawPose {
  x: number;
  z: number;
  headY: number;
  open: number;
  swingX: number;
  swingZ: number;
}

const CARRIAGE_Y = 160;
const TIP_OFFSET = 24;

const VIEWS: Record<ViewPreset, { dir: THREE.Vector3; target: THREE.Vector3 }> = {
  front: { dir: new THREE.Vector3(0, 0.1, 1), target: new THREE.Vector3(0, 112, 0) },
  side: { dir: new THREE.Vector3(1, 0.08, 0.02), target: new THREE.Vector3(0, 106, 0) },
  iso: { dir: new THREE.Vector3(0.66, 0.5, 0.86), target: new THREE.Vector3(0, 104, 0) },
};

interface PrizeEntry {
  placed: PlacedPlushie;
  object: THREE.Group;
  held: boolean;
}

interface Falling {
  id: string;
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsed: number;
  duration: number;
  mode: "chute" | "floor";
}

export interface SceneStats {
  objects: number;
  triangles: number;
}

export class SceneController {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private machine: Machine;
  private theme: ThemeId;
  private prizes = new Map<string, PrizeEntry>();
  private heldId: string | null = null;
  private falling: Falling[] = [];
  private keyLight: THREE.SpotLight;
  private rimA: THREE.PointLight;
  private rimB: THREE.PointLight;
  private ambient: THREE.AmbientLight;
  private hemi: THREE.HemisphereLight;
  private fill: THREE.DirectionalLight;
  private cabinLight: THREE.PointLight;

  private laserGroup = new THREE.Group();
  private laserRing: THREE.Mesh;
  private laserBeam: THREE.Mesh;
  private laserSpot: THREE.Mesh;

  private view: ViewPreset = "front";
  private currentPos = new THREE.Vector3();
  private currentTarget = new THREE.Vector3();
  private desiredPos = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private cameraSnap = true;

  private pose: ClawPose = { x: 0, z: 10, headY: CLAW_HEAD_REST_Y, open: 1, swingX: 0, swingZ: 0 };
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private canvas: HTMLCanvasElement, theme: ThemeId) {
    this.theme = theme;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 10, 2200);

    this.machine = buildMachine(theme);
    this.scene.add(this.machine.root);

    this.ambient = new THREE.AmbientLight("#c9b7ff", 0.55);
    this.scene.add(this.ambient);

    this.hemi = new THREE.HemisphereLight("#bfe6ff", "#241040", 0.7);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.SpotLight("#fff2ff", 2.7, 0, 0.6, 0.65, 0);
    this.keyLight.position.set(40, 330, 170);
    this.keyLight.target.position.set(0, 20, 0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 120;
    this.keyLight.shadow.camera.far = 700;
    this.keyLight.shadow.bias = -0.0009;
    this.keyLight.shadow.normalBias = 0.6;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimA = new THREE.PointLight("#ff2d95", 7000, 0, 2);
    this.rimA.position.set(-190, 150, -40);
    this.scene.add(this.rimA);

    this.rimB = new THREE.PointLight("#21e6ff", 6000, 0, 2);
    this.rimB.position.set(190, 120, 40);
    this.scene.add(this.rimB);

    this.fill = new THREE.DirectionalLight("#dfe8ff", 0.5);
    this.fill.position.set(0, 160, 320);
    this.scene.add(this.fill);

    // soft white light inside the cabinet so the plushies read clearly
    this.cabinLight = new THREE.PointLight("#ffffff", 4200, 260, 2);
    this.cabinLight.position.set(0, 150, 8);
    this.scene.add(this.cabinLight);

    // laser drop guide
    this.laserRing = new THREE.Mesh(
      new THREE.TorusGeometry(9, 0.5, 8, 40),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#7bffd5"),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.laserRing.rotation.x = -Math.PI / 2;

    this.laserSpot = new THREE.Mesh(
      new THREE.CircleGeometry(8.2, 32),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#7bffd5"),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.laserSpot.rotation.x = -Math.PI / 2;

    this.laserBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 1, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#7bffd5"),
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    this.laserGroup.add(this.laserRing, this.laserSpot, this.laserBeam);
    this.laserGroup.visible = false;
    this.scene.add(this.laserGroup);

    this.setTheme(theme);
    this.setView("front", true);
    this.resize();

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas.parentElement ?? canvas);
    }
  }

  /* ---------------- theme & views ---------------- */

  setTheme(theme: ThemeId): void {
    this.theme = theme;
    this.machine.setTheme(theme);
    if (theme === "pastel") {
      this.ambient.color.set("#fff4e2");
      this.ambient.intensity = 0.72;
      this.hemi.color.set("#fffdf6");
      this.hemi.groundColor.set("#dcc8b8");
      this.hemi.intensity = 0.7;
      this.keyLight.color.set("#fff8ee");
      this.keyLight.intensity = 1.9;
      this.rimA.color.set("#ff8ab5");
      this.rimA.intensity = 5200;
      this.rimB.color.set("#63d3c6");
      this.rimB.intensity = 4600;
      this.cabinLight.intensity = 3600;
      this.fill.intensity = 0.7;
      this.scene.background = new THREE.Color("#ffeef4");
      this.renderer.toneMappingExposure = 0.82;
    } else {
      this.ambient.color.set("#c9b7ff");
      this.ambient.intensity = 0.55;
      this.hemi.color.set("#bfe6ff");
      this.hemi.groundColor.set("#241040");
      this.hemi.intensity = 0.7;
      this.keyLight.color.set("#fff2ff");
      this.keyLight.intensity = 2.7;
      this.rimA.color.set("#ff2d95");
      this.rimA.intensity = 7000;
      this.rimB.color.set("#21e6ff");
      this.rimB.intensity = 6000;
      this.cabinLight.intensity = 4200;
      this.fill.intensity = 0.5;
      this.scene.background = new THREE.Color("#0a0618");
      this.renderer.toneMappingExposure = 1.12;
    }
  }

  setView(view: ViewPreset, immediate = false): void {
    this.view = view;
    this.cameraSnap = immediate;
  }

  private frameCamera(): void {
    const view = VIEWS[this.view];
    const aspect = this.camera.aspect || 1;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const fitHeight = 300;
    const fitWidth = 250;
    const distV = fitHeight / 2 / Math.tan(halfFov);
    const distH = fitWidth / 2 / (Math.tan(halfFov) * aspect);
    const distance = Math.max(distV, distH, 360);
    this.desiredPos.copy(view.dir).normalize().multiplyScalar(distance).add(view.target);
    this.desiredTarget.copy(view.target);
    if (this.cameraSnap) {
      this.currentPos.copy(this.desiredPos);
      this.currentTarget.copy(this.desiredTarget);
      this.cameraSnap = false;
    }
  }

  /* ---------------- prizes ---------------- */

  setPrizes(placed: PlacedPlushie[]): void {
    for (const entry of this.prizes.values()) {
      this.scene.remove(entry.object);
      disposePlushie(entry.object);
    }
    this.prizes.clear();
    this.heldId = null;
    this.falling = [];

    for (const item of placed) {
      const def = getPlushie(item.id);
      const object = buildPlushie(def);
      // make rare/secret prizes feel a touch more special
      const y = FIELD.matY + (item.layer ? def.height * 0.35 : 0) + 1.5;
      object.position.set(item.x, y, item.z);
      object.rotation.y = item.rotation;
      object.rotation.z = item.tilt;
      this.scene.add(object);
      this.prizes.set(item.id, { placed: item, object, held: false });
    }
  }

  attachPrize(id: string): void {
    const entry = this.prizes.get(id);
    if (!entry) return;
    this.heldId = id;
    entry.held = true;
  }

  detachPrize(): void {
    if (this.heldId) {
      const entry = this.prizes.get(this.heldId);
      if (entry) entry.held = false;
    }
    this.heldId = null;
  }

  /** Remove a prize from the machine (it has been won). */
  removePrize(id: string): void {
    const entry = this.prizes.get(id);
    if (!entry) return;
    this.prizes.delete(id);
    if (this.heldId === id) this.heldId = null;
    this.falling = this.falling.filter((f) => f.id !== id);
    this.scene.remove(entry.object);
    disposePlushie(entry.object);
  }

  /** Prize falls into the chute after a win. */
  dropToChute(id: string): void {
    const entry = this.prizes.get(id);
    if (!entry) return;
    entry.held = false;
    if (this.heldId === id) this.heldId = null;
    const from = entry.object.position.clone();
    this.falling.push({
      id,
      from,
      to: new THREE.Vector3(-47, 2, 41),
      elapsed: 0,
      duration: 0.62,
      mode: "chute",
    });
  }

  /** A slipped prize tumbles back onto the pile. */
  dropToFloor(id: string, x: number, z: number): void {
    const entry = this.prizes.get(id);
    if (!entry) return;
    entry.held = false;
    if (this.heldId === id) this.heldId = null;
    const from = entry.object.position.clone();
    const clampedX = THREE.MathUtils.clamp(x, FIELD.pile.x0 + 12, FIELD.pile.x1 - 12);
    const clampedZ = THREE.MathUtils.clamp(z, FIELD.pile.z0 + 10, FIELD.pile.z1 - 6);
    this.falling.push({
      id,
      from,
      to: new THREE.Vector3(clampedX, FIELD.matY + 2, clampedZ),
      elapsed: 0,
      duration: 0.5,
      mode: "floor",
    });
  }

  setLaser(active: boolean, overTarget = false): void {
    this.laserGroup.visible = active;
    if (!active) return;
    const color = overTarget ? "#ffd166" : "#7bffd5";
    (this.laserRing.material as THREE.MeshBasicMaterial).color.set(color);
    (this.laserSpot.material as THREE.MeshBasicMaterial).color.set(color);
    (this.laserBeam.material as THREE.MeshBasicMaterial).color.set(color);
  }

  /* ---------------- claw ---------------- */

  setClawPose(pose: ClawPose): void {
    this.pose = pose;
    const { beam, carriage, head, cable, prongs } = this.machine.claw;
    beam.position.z = pose.z;
    carriage.position.x = pose.x;

    const hangLength = Math.max(4, CARRIAGE_Y - pose.headY);
    const headX = pose.x + Math.sin(pose.swingX) * hangLength;
    const headZ = pose.z + Math.sin(pose.swingZ) * hangLength;
    head.position.set(headX, pose.headY, headZ);
    head.rotation.z = -pose.swingX;
    head.rotation.x = pose.swingZ;

    const from = new THREE.Vector3(0, 0, 0);
    const to = new THREE.Vector3(headX - pose.x, pose.headY + 5 - CARRIAGE_Y, headZ - pose.z);
    const dir = new THREE.Vector3().subVectors(to, from);
    const length = dir.length();
    cable.position.copy(from).addScaledVector(dir, 0.5);
    cable.scale.set(1, length, 1);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());

    const openAngle = 0.12 + pose.open * 0.5;
    for (const hinge of prongs) {
      hinge.rotation.z = openAngle;
    }
  }

  /* ---------------- loop ---------------- */

  update(dt: number, time: number): void {
    if (this.disposed) return;
    this.machine.update(time, dt);

    // held prize follows the claw tips
    if (this.heldId) {
      const entry = this.prizes.get(this.heldId);
      if (entry) {
        const def = getPlushie(entry.placed.id);
        const hang = Math.max(4, CARRIAGE_Y - this.pose.headY);
        const tipX = this.pose.x + Math.sin(this.pose.swingX) * hang;
        const tipZ = this.pose.z + Math.sin(this.pose.swingZ) * hang;
        const tipY = this.pose.headY - TIP_OFFSET;
        entry.object.position.set(tipX, tipY - def.height * 0.42, tipZ);
        entry.object.rotation.z = -this.pose.swingX * 0.8;
        entry.object.rotation.x = this.pose.swingZ * 0.8;
        entry.object.rotation.y += dt * 0.35;
      }
    }

    // prize release tweens
    for (let i = this.falling.length - 1; i >= 0; i -= 1) {
      const fall = this.falling[i];
      const entry = this.prizes.get(fall.id);
      if (!entry) {
        this.falling.splice(i, 1);
        continue;
      }
      fall.elapsed += dt;
      const t = Math.min(1, fall.elapsed / fall.duration);
      if (fall.mode === "chute") {
        const eased = t * t;
        entry.object.position.lerpVectors(fall.from, fall.to, eased);
        entry.object.position.y = fall.from.y + (fall.to.y - fall.from.y) * eased + Math.sin(t * Math.PI) * 6;
        const scale = 1 - 0.82 * eased;
        entry.object.scale.setScalar(Math.max(0.16, scale));
        entry.object.rotation.y += dt * 6;
        if (t >= 1) {
          entry.object.visible = false;
          this.falling.splice(i, 1);
        }
      } else {
        const eased = Math.min(1, 0.35 + t * 0.9);
        entry.object.position.lerpVectors(fall.from, fall.to, eased);
        entry.object.position.y =
          fall.from.y + (fall.to.y - fall.from.y) * (t * t) + Math.sin(t * Math.PI) * 8;
        entry.object.rotation.z *= 0.94;
        if (t >= 1) {
          entry.object.position.copy(fall.to);
          entry.object.rotation.set(0, entry.object.rotation.y, 0);
          this.falling.splice(i, 1);
        }
      }
    }

    // laser guide under the claw tips
    if (this.laserGroup.visible) {
      const hang = Math.max(4, CARRIAGE_Y - this.pose.headY);
      const tipX = this.pose.x + Math.sin(this.pose.swingX) * hang;
      const tipZ = this.pose.z + Math.sin(this.pose.swingZ) * hang;
      this.laserRing.position.set(tipX, FIELD.matY + 0.6, tipZ);
      this.laserSpot.position.set(tipX, FIELD.matY + 0.3, tipZ);
      const height = Math.max(2, this.pose.headY - TIP_OFFSET - FIELD.matY);
      this.laserBeam.position.set(tipX, FIELD.matY + height / 2, tipZ);
      this.laserBeam.scale.set(1, height, 1);
      const pulse = 1 + Math.sin(time * 6) * 0.06;
      this.laserRing.scale.setScalar(pulse);
    }

    this.frameCamera();
    this.currentPos.lerp(this.desiredPos, Math.min(1, dt * 7.5));
    this.currentTarget.lerp(this.desiredTarget, Math.min(1, dt * 7.5));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentTarget);

    this.renderer.render(this.scene, this.camera);
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    const width = Math.max(1, parent?.clientWidth ?? this.canvas.clientWidth ?? 1);
    const height = Math.max(1, parent?.clientHeight ?? this.canvas.clientHeight ?? 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  getStats(): SceneStats {
    let triangles = 0;
    let objects = 0;
    this.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        objects += 1;
        const geo = child.geometry;
        const count = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
        triangles += count;
      }
    });
    return { objects, triangles: Math.round(triangles) };
  }

  dispose(): void {
    this.disposed = true;
    this.resizeObserver?.disconnect();
    for (const entry of this.prizes.values()) {
      this.scene.remove(entry.object);
      disposePlushie(entry.object);
    }
    this.prizes.clear();
    this.machine.dispose();
    this.laserRing.geometry.dispose();
    this.laserSpot.geometry.dispose();
    this.laserBeam.geometry.dispose();
    (this.laserRing.material as THREE.Material).dispose();
    (this.laserSpot.material as THREE.Material).dispose();
    (this.laserBeam.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}

/* ------------------------------------------------------------------ *
 * Standalone turntable used by the trophy shelf modal
 * ------------------------------------------------------------------ */

export class TurntableViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private group: THREE.Group | null = null;
  private frame = 0;
  private raf = 0;
  private disposed = false;
  private spin = 0;
  private targetSpin = 0;
  private dragging = false;
  private lastX = 0;

  constructor(private canvas: HTMLCanvasElement, private plushieId: string, theme: ThemeId) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(36, 1, 1, 400);
    this.camera.position.set(0, 22, 104);
    this.camera.lookAt(0, 12, 0);

    this.scene.add(new THREE.AmbientLight("#ffffff", theme === "pastel" ? 2.1 : 1.4));
    const key = new THREE.DirectionalLight("#ffffff", theme === "pastel" ? 2.6 : 2.2);
    key.position.set(30, 60, 55);
    this.scene.add(key);
    const rim = new THREE.PointLight(theme === "pastel" ? "#8ee8d8" : "#ff4fae", 40, 0, 0);
    rim.position.set(-45, 25, -30);
    this.scene.add(rim);
    const rim2 = new THREE.PointLight(theme === "pastel" ? "#ffb3c7" : "#42e6ff", 35, 0, 0);
    rim2.position.set(40, 10, -25);
    this.scene.add(rim2);

    // pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(21, 24, 3, 48),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme === "pastel" ? "#fff1e4" : "#221340"),
        roughness: 0.35,
        metalness: 0.4,
      }),
    );
    base.position.y = -1.5;
    this.scene.add(base);

    const def = getPlushie(plushieId);
    const model = buildPlushie(def);
    model.position.y = 0;
    this.scene.add(model);
    this.group = model;

    const onDown = (e: PointerEvent) => {
      this.dragging = true;
      this.lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.targetSpin += (e.clientX - this.lastX) * 0.012;
      this.lastX = e.clientX;
    };
    const onUp = () => {
      this.dragging = false;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    this.cleanup = () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };

    this.resize();
    this.loop();
  }

  private cleanup: () => void = () => undefined;

  resize(): void {
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent?.clientWidth ?? this.canvas.clientWidth);
    const h = Math.max(1, parent?.clientHeight ?? this.canvas.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    this.targetSpin += 0.006;
    this.spin += (this.targetSpin - this.spin) * 0.12;
    if (this.group) {
      this.group.rotation.y = this.spin;
      this.group.position.y = Math.sin(performance.now() * 0.0012) * 1.2 + 1.5;
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.cleanup();
    if (this.group) {
      this.scene.remove(this.group);
      disposePlushie(this.group);
    }
    this.renderer.dispose();
  }
}
