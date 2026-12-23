import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  PointLight,
  Scene,
  Shape,
  Vector2,
} from "three";
import { SIGNALS, createRandom } from "../assets";
import { createHeroFrame } from "../hero/frame";
import type { StageMessage } from "../messages";
import { Spring } from "../spring";
import { clamp01, mix, smooth, type Stage, type StageContext } from "../stage";

/** Eight letters, one per ring. */
const WORDS = ["COURTADE", "PASSWORD", "FIREWALL", "SECURITY", "EXPLOITS"];
const RING_COUNT = 8;
const FACES = 12;
const STEP = (Math.PI * 2) / FACES;
const RADIUS = 1.36;
const PITCH = 0.86;
const WIDTH = 0.72;
const HOLD_SECONDS = 4.2;
const RINGS = [
  { radius: 3.4, depth: 0.55, petals: 14, swell: 5, curves: 14 },
  { radius: 5.0, depth: 0.7, petals: 22, swell: 6, curves: 16 },
];

function ringShape(): Shape {
  const shape = new Shape();
  for (let i = 0; i <= FACES; i++) {
    const angle = (i + 0.5) * STEP;
    const r = RADIUS / Math.cos(STEP / 2);
    if (i === 0) shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  const hole = new Shape();
  hole.absarc(0, 0, 0.72, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

/** A cipher machine: engraved rings that spin until a word lines up. */
export function createCryptexStage({ assets, reducedMotion }: StageContext): Stage {
  const { materials } = assets;
  const scene = new Scene();
  scene.environment = assets.studio;
  const frame = createHeroFrame(scene, {
    assets,
    rings: RINGS,
    wide: { x: 0.695, y: 0.645, size: 0.96 },
    tall: { x: 0.5, y: 0.79, size: 0.66 },
    reducedMotion,
  });

  const random = createRandom(23);
  const dark = materials.brassPolished.clone();
  dark.color.copy(materials.brass.color).multiplyScalar(0.72);
  dark.roughness = 0.27;
  const machine = new Group();
  scene.add(machine);

  const ringGeometry = new ExtrudeGeometry(ringShape(), { depth: WIDTH - 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 48 });
  ringGeometry.translate(0, 0, -(WIDTH - 0.12) / 2);
  ringGeometry.rotateY(Math.PI / 2);

  /** Letters of ring r, face f. Each word has its own face; the others are decoys. */
  const faces = Array.from({ length: RING_COUNT }, (_, ring) =>
    Array.from({ length: FACES }, (_, face) => (face < WORDS.length ? WORDS[face][ring] : String.fromCharCode(65 + Math.floor(random() * 26)))),
  );

  const rings = faces.map((letters, index) => {
    const spinner = new Group();
    spinner.position.x = (index - (RING_COUNT - 1) / 2) * PITCH;
    spinner.add(new Mesh(ringGeometry, index % 2 ? dark : materials.brassPolished));
    const plates = letters.map((letter, face) => {
      const engraved = new MeshBasicMaterial({ color: "#1a0d02", transparent: true, depthWrite: false });
      const lit = new MeshBasicMaterial({ color: assets.tones.flame[1].clone().multiplyScalar(3.4), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
      const plate = new Group();
      plate.add(new Mesh(new PlaneGeometry(0.56, 0.62), engraved), new Mesh(new PlaneGeometry(0.56, 0.62), lit));
      plate.children[1].position.z = 0.004;
      const angle = face * STEP;
      plate.position.set(0, Math.sin(angle) * (RADIUS + 0.056), Math.cos(angle) * (RADIUS + 0.056));
      plate.rotation.x = -angle;
      spinner.add(plate);
      return { letter, engraved, lit };
    });
    machine.add(spinner);
    return { spinner, plates, turn: new Spring(-index * 1.7, 26, 7.5), kick: 0 };
  });

  // ── Axle, core and ends ─────────────────────────────────────
  const length = RING_COUNT * PITCH;
  const glow = new MeshPhysicalMaterial({ color: "#3a1204", emissive: assets.tones.flame[0].clone(), emissiveIntensity: 1.6, roughness: 0.2, clearcoat: 1 });
  const core = new Mesh(new CylinderGeometry(0.62, 0.62, length + 0.6, 48), glow);
  core.rotation.z = Math.PI / 2;
  machine.add(core);
  const profile = [[0, 0], [1.42, 0], [1.56, 0.08], [1.56, 0.26], [1.4, 0.34], [1.18, 0.38], [1.18, 0.5], [1.32, 0.58], [1.32, 0.72], [0.98, 0.86], [0.62, 0.95], [0.5, 1.08], [0.56, 1.2], [0.36, 1.34], [0, 1.38]].map(([r, h]) => new Vector2(r, h));
  const capGeometry = new LatheGeometry(profile, 72);
  const ruby = new MeshPhysicalMaterial({ color: "#7a0a12", roughness: 0.05, clearcoat: 1, emissive: new Color(SIGNALS.ember), emissiveIntensity: 0.35, flatShading: true });
  const ends = ([1, -1] as const).map((side) => {
    const end = new Group();
    const cap = new Mesh(capGeometry, materials.brassPolished);
    cap.rotation.z = -side * (Math.PI / 2);
    const band = new Mesh(new CylinderGeometry(1.585, 1.585, 0.05, 72), materials.steel);
    band.rotation.z = Math.PI / 2;
    band.position.x = side * 0.17;
    const gem = new Mesh(new OctahedronGeometry(0.25, 0), ruby);
    gem.position.x = side * 1.55;
    end.add(cap, band, gem);
    machine.add(end);
    return { side, end, gem };
  });

  // ── The line where the word is read ─────────────────────────
  const rails = [0.42, -0.42].map((y) => {
    const rail = new Mesh(new BoxGeometry(length + 0.3, 0.05, 0.07), materials.steel);
    rail.position.set(0, y, RADIUS + 0.2);
    machine.add(rail);
    return rail;
  });
  const reading = new PointLight("#ffc879", 4, 0, 1.5);
  reading.position.set(0, 1.6, RADIUS + 4.5);
  const inner = new PointLight(assets.tones.flame[0], 0, 0, 1.5);
  machine.add(reading, inner);

  let atlas: CanvasTexture<ImageBitmap> | null = null;
  let word = 0;
  let clock = 0;
  let hovered = -1;

  function spinTo(next: number, turns: boolean) {
    word = next % WORDS.length;
    clock = 0;
    rings.forEach((ring, index) => {
      const full = Math.PI * 2;
      const aim = word * STEP;
      const base = Math.round((ring.turn.target - aim) / full) * full + aim;
      ring.turn.target = base + (turns ? full * (index % 2 ? -1 : 1) : 0);
    });
  }

  function dressLetters(image: ImageBitmap) {
    atlas?.dispose();
    const sheet = new CanvasTexture(image);
    sheet.flipY = false;
    atlas = sheet;
    for (const { plates } of rings) {
      for (const { letter, engraved, lit } of plates) {
        const map = sheet.clone();
        map.repeat.set(1 / 26, -1);
        map.offset.set((letter.charCodeAt(0) - 65) / 26, 1);
        for (const material of [engraved, lit]) {
          material.map?.dispose();
          material.map = map;
          material.needsUpdate = true;
        }
      }
    }
  }

  spinTo(0, false);

  return {
    scene,
    camera: frame.camera,
    look: { exposure: 1.1, bloom: 1.2, threshold: 1.25 },
    resize: frame.resize,
    receive(message: StageMessage) {
      frame.receive(message);
      if (message.type === "glyphs") dressLetters(message.image);
      if (message.type === "poke") spinTo(word + 1, true);
    },
    update(dt, time) {
      frame.update(dt, time);
      const { state } = frame;
      clock += dt;
      if (clock > HOLD_SECONDS && !reducedMotion && state.progress < 0.1) spinTo(word + 1, true);

      const apart = smooth(0.05, 0.6, state.progress);
      machine.scale.setScalar(state.scale * 0.9);
      machine.position.set(state.x, state.y + Math.sin(time * 0.7) * 0.06, 0);
      machine.rotation.set(0.1 + state.lean.y * 0.18 + apart * 0.2, -0.3 + state.lean.x * 0.26 + Math.sin(time * 0.4) * 0.03 - apart * 0.35, 0.1);

      // The ring under the pointer slips; it finds its place again when left alone.
      const pointer = frame.pointerInWorld();
      const local = (pointer.x - state.x) / (state.scale * 0.9 * Math.cos(machine.rotation.y));
      const over = Math.abs(pointer.y - state.y) < 1.7 * state.scale && !reducedMotion ? Math.round(local / PITCH + (RING_COUNT - 1) / 2) : -1;
      if (over !== hovered && over >= 0 && over < RING_COUNT) rings[over].turn.velocity += 9 * (over % 2 ? -1 : 1);
      hovered = over;

      rings.forEach(({ spinner, plates, turn }, index) => {
        // Rings lock one after the other, left to right.
        turn.step(dt * (1.15 - index * 0.075));
        const spread = (index - (RING_COUNT - 1) / 2) * PITCH * (1 + apart * 0.62);
        spinner.position.x = spread;
        spinner.rotation.x = turn.value;
        const settled = clamp01(1 - Math.abs(turn.velocity) * 0.5 - Math.abs(turn.target - turn.value) * 2.5);
        plates.forEach(({ lit, engraved }, face) => {
          lit.opacity = (face === word ? settled : 0) * (0.85 + 0.15 * Math.sin(time * 3 + index)) * (atlas ? 1 : 0);
          engraved.opacity = atlas ? 0.9 : 0;
        });
      });
      const half = (length / 2) * (1 + apart * 0.62) - 0.04;
      ends.forEach(({ side, end, gem }) => {
        end.position.x = side * half;
        end.rotation.x = -time * 0.12 * side;
        gem.rotation.x = time * 0.6;
      });
      core.scale.y = 1 + apart * 0.62;
      rails.forEach((rail) => {
        rail.scale.x = 1 + apart * 0.62;
        rail.position.z = RADIUS + 0.2 + apart * 0.4;
      });
      glow.emissiveIntensity = mix(1.2, 3.4, apart) + 0.2 * Math.sin(time * 2);
      inner.intensity = apart * 16;
      reading.intensity = 15 + 2 * Math.sin(time * 1.4);
    },
    dispose() {
      frame.dispose();
      rings.forEach(({ plates }) => plates.forEach(({ engraved, lit }) => (engraved.map?.dispose(), engraved.dispose(), lit.dispose())));
      atlas?.dispose();
      [glow, ruby, dark].forEach((material) => material.dispose());
    },
  };
}
