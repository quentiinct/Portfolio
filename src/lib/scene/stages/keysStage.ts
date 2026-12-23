import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  PointLight,
  Scene,
  Shape,
  Vector2,
  type Material,
  type MeshStandardMaterial,
} from "three";
import { SIGNALS, type SharedMaterials } from "../assets";
import { createGuilloche } from "../guilloche";
import type { Point, StageMessage } from "../messages";
import { Spring } from "../spring";
import { createPixelCamera, ease, type Stage, type StageContext } from "../stage";

const BOW_X = -0.95;
const BLADE = { from: -0.4, to: 1.32, top: 0.17, bottom: -0.17 };
const CUTS = [0.13, 0.22, 0.08, 0.18, 0.25];
const CUT = { first: -0.08, width: 0.27 };
/** Only the first key is earned; the others are still on the bench. */
const EARNED = 1;
const CUTS_DONE = 2;
/** Colder than the shared steel: the studio light is warm, and these rings are ice. */
const STEEL = "#8fb0dc";

function bowShape(): Shape {
  const outline = Array.from({ length: 120 }, (_, i) => {
    const angle = (i / 120) * Math.PI * 2;
    const radius = 0.54 + 0.055 * Math.cos(4 * angle + Math.PI);
    return { x: BOW_X + Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
  const shape = new Shape();
  shape.moveTo(outline[0].x, outline[0].y);
  outline.slice(1).forEach(({ x, y }) => shape.lineTo(x, y));
  shape.closePath();
  // Four petals cut out of the bow leave a tracery, like a rose window.
  for (let petal = 0; petal < 4; petal++) {
    const angle = (petal * Math.PI) / 2 + Math.PI / 4;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const contour = Array.from({ length: 48 }, (_, i) => {
      const turn = (i / 48) * Math.PI * 2;
      const along = 0.265 + 0.185 * Math.cos(turn);
      const across = 0.15 * Math.sin(turn) * (0.45 + 0.55 * ((along - 0.08) / 0.37));
      return new Vector2(BOW_X + along * cos - across * sin, along * sin + across * cos);
    });
    shape.holes.push(new Path(contour.reverse()));
  }
  return shape;
}

function bladeShape(cuts: number): Shape {
  const shape = new Shape();
  shape.moveTo(BLADE.from, BLADE.bottom);
  shape.lineTo(BLADE.to - 0.12, BLADE.bottom);
  shape.lineTo(BLADE.to, 0);
  shape.lineTo(BLADE.to - 0.12, BLADE.top);
  CUTS.slice(0, cuts)
    .map((depth, index) => ({ depth, x: CUT.first + index * CUT.width }))
    .reverse()
    .forEach(({ depth, x }) => {
      shape.lineTo(x + 0.23, BLADE.top);
      shape.lineTo(x + 0.16, BLADE.top - depth);
      shape.lineTo(x + 0.08, BLADE.top - depth);
      shape.lineTo(x, BLADE.top);
    });
  shape.lineTo(BLADE.from, BLADE.top);
  shape.closePath();
  return shape;
}

function createKey(metal: Material, cuts: number, materials: SharedMaterials): Group {
  const group = new Group();
  const cast = (shape: Shape, depth: number) => {
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.028,
      bevelSegments: 4,
      curveSegments: 28,
    });
    geometry.translate(0, 0, -depth / 2);
    group.add(new Mesh(geometry, metal));
  };
  cast(bowShape(), 0.1);
  cast(bladeShape(cuts), 0.05);
  for (const [x, radius, width] of [
    [-0.42, 0.21, 0.06],
    [-0.33, 0.17, 0.05],
    [-0.255, 0.2, 0.045],
  ]) {
    const ring = new Mesh(new CylinderGeometry(radius, radius, width, 40), metal);
    ring.rotation.z = Math.PI / 2;
    group.add(ring.translateY(0));
    ring.position.x = x;
  }
  const groove = new Mesh(new BoxGeometry(1.36, 0.035, 0.115), materials.brassDark);
  groove.position.set(0.48, -0.07, 0);
  group.add(groove);
  return group;
}

/** The credentials as keys: finished in brass when earned, still being cut when not. */
export function createKeysStage({ assets, reducedMotion }: StageContext): Stage {
  const { materials } = assets;
  const scene = new Scene();
  scene.environment = assets.studio;
  scene.environmentIntensity = 1.15;
  // Satin rather than mirror: a flat face that only reflects turns black as soon as
  // it looks at a dark corner of the studio. Part of its colour comes from the light.
  const satin = (metal: MeshStandardMaterial) => {
    const material = metal.clone();
    material.metalness = 0.62;
    material.roughness = 0.36;
    return material;
  };
  const metals = [satin(materials.brassPolished), satin(materials.steel)];
  metals[1].color.set(STEEL);
  const front = new DirectionalLight("#fff4fb", 2.6);
  front.position.set(-2, 3, 6);
  scene.add(front);
  const view = createPixelCamera(18);
  const lamp = new PointLight("#ffe6f0", 11, 0, 1.6);
  scene.add(lamp);

  const laserMaterial = new MeshBasicMaterial({
    color: new Color("#ff9a8a").multiplyScalar(6),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const laserGeometry = new PlaneGeometry(0.012, 0.62);

  const entries = [0, 1, 2].map((index) => {
    const earned = index < EARNED;
    const holder = new Group();
    const key = createKey(metals[earned ? 0 : 1], earned ? CUTS.length : CUTS_DONE, materials);
    const seal = createGuilloche(
      [
        { radius: 0.62, depth: 0.16, petals: 10, swell: 5, curves: 9 },
        { radius: 1.02, depth: 0.17, petals: 18, swell: 6, curves: 10 },
      ],
      earned ? assets.tones.accent : new Color(SIGNALS.ice),
      earned ? 0.3 : 0.12,
    );
    seal.lines.position.set(BOW_X, 0, -0.7);
    holder.add(key, seal.lines);

    const laser = earned ? null : new Mesh(laserGeometry, laserMaterial);
    const glow = earned ? null : new PointLight("#ff7aa0", 1.5, 0, 1.8);
    if (laser && glow) key.add(laser, glow);
    holder.visible = false;
    scene.add(holder);
    return { holder, key, seal, laser, glow, spin: new Spring(0, 26, 7), enter: new Spring(0, 34, 9) };
  });

  let pointer: Point | null = null;
  let highlighted: number | null = null;
  let places: Point[] = [];
  let entered = reducedMotion;
  const lean = { x: 0, y: 0 };

  function arrange() {
    places.forEach((point, index) => {
      const entry = entries[index];
      if (!entry) return;
      const at = view.toWorld(point);
      entry.holder.visible = true;
      entry.holder.position.set(at.x, at.y, 0);
    });
  }

  return {
    scene,
    camera: view.camera,
    look: { exposure: 1.1, bloom: 0.7, threshold: 1.7 },
    resize(width, height) {
      view.resize(width, height);
      arrange();
    },
    receive(message: StageMessage) {
      if (message.type === "layout") {
        places = message.points;
        arrange();
      }
      if (message.type === "progress") entered = message.value > 0;
      if (message.type === "pointer") pointer = message.at && !reducedMotion ? view.toWorld(message.at) : null;
      if (message.type === "highlight") {
        highlighted = message.index;
        const entry = message.index === null ? null : entries[message.index];
        if (entry) entry.spin.target += Math.PI * 2;
      }
    },
    update(dt, time) {
      lean.x = ease(lean.x, Math.max(-1, Math.min(1, (pointer?.x ?? 0) * 0.22)), 4, dt);
      lean.y = ease(lean.y, Math.max(-1, Math.min(1, (pointer?.y ?? 0) * 0.12)), 4, dt);
      lamp.position.set(ease(lamp.position.x, pointer?.x ?? 0, 5, dt), ease(lamp.position.y, pointer?.y ?? 1, 5, dt), 1.9);

      entries.forEach(({ holder, key, seal, laser, glow, spin, enter }, index) => {
        enter.target = entered ? 1 : 0;
        spin.step(dt);
        enter.step(dt * (1 - index * 0.16));
        const sway = Math.sin(time * 0.8 + index * 1.9);
        key.rotation.set(spin.value + sway * 0.24 + lean.y + 0.2, lean.x * 0.7 - 0.34 + sway * 0.12, -0.05 + sway * 0.025);
        key.position.set(-(1 - enter.value) * 4, Math.sin(time * 1.1 + index) * 0.03, highlighted === index ? 0.35 : 0);
        holder.scale.setScalar(0.94);
        seal.uniforms.time.value = time * 1.6;
        seal.uniforms.drawn.value = Math.max(0, enter.value);
        seal.uniforms.pulse.value = ease(seal.uniforms.pulse.value, highlighted === index ? 0.8 : 0, 6, dt);

        if (!laser || !glow) return;
        // The cutter goes back and forth over the part that is still blank.
        const from = CUT.first + CUTS_DONE * CUT.width;
        const at = from + (Math.sin(time * 0.9 + index) * 0.5 + 0.5) * CUT.width * (CUTS.length - CUTS_DONE);
        const spark = 0.7 + 0.3 * Math.sin(time * 41 + index) * Math.sin(time * 27);
        laser.position.set(at, 0.36, 0.05);
        laser.scale.x = 0.7 + spark;
        glow.position.set(at, 0.22, 0.12);
        glow.intensity = spark * 1.7;
      });
    },
    dispose() {
      entries.forEach(({ seal }) => seal.dispose());
      metals.forEach((metal) => metal.dispose());
      laserMaterial.dispose();
      laserGeometry.dispose();
    },
  };
}
