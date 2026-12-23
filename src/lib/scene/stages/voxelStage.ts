import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, PointLight, Quaternion, Scene, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createRandom } from "../assets";
import type { Point, StageMessage } from "../messages";
import { PIXELS_PER_UNIT, createPixelCamera, ease, smooth, type Stage, type StageContext } from "../stage";
import { FEATHER, SCISSORS } from "../voxelData";

type Voxel = {
  /** Place in the icon, in voxels from its centre, y up. */
  at: Vector3;
  color: Color;
  /** Rank in the assembly, from 0 to 1. */
  order: number;
  scatter: Vector3;
};

type Icon = {
  rows: readonly string[];
  shades: readonly string[];
  /** Colour of one pixel, when it isn't simply its shade. */
  tint?: (x: number, y: number) => string | null;
  metalness: number;
  light: string;
  /** Moves an assembled voxel. `at` may be changed in place. */
  play: (at: Vector3, x: number, y: number, time: number) => number;
};

const ASSEMBLY_SECONDS = 1.7;
const AXIS_Z = new Vector3(0, 0, 1);

function createVoxelStage(icon: Icon, { assets, reducedMotion }: StageContext): Stage {
  const width = icon.rows[0].length;
  const height = icon.rows.length;
  const random = createRandom(width * height);
  const pixels = icon.rows.flatMap((row, y) => [...row].map((shade, x) => ({ shade, x, y })).filter((p) => p.shade !== "."));
  const voxels: Voxel[] = pixels.map(({ shade, x, y }) => ({
    at: new Vector3(x - width / 2, height / 2 - y, 0),
    color: new Color(icon.tint?.(x, y) ?? icon.shades[Number(shade)]),
    order: (x / width) * 0.35 + (y / height) * 0.35 + random() * 0.3,
    scatter: new Vector3((random() - 0.5) * 90, (random() - 0.5) * 80, (random() - 0.2) * 70),
  }));

  const scene = new Scene();
  scene.environment = assets.studio;
  scene.environmentIntensity = 0.9;
  const view = createPixelCamera(26);
  const geometry = new RoundedBoxGeometry(0.95, 0.95, 2.6, 2, 0.16);
  const material = new MeshStandardMaterial({ metalness: icon.metalness, roughness: 0.32 });
  const mesh = new InstancedMesh(geometry, material, voxels.length);
  mesh.frustumCulled = false;
  voxels.forEach((voxel, i) => mesh.setColorAt(i, voxel.color));
  const model = new Group();
  model.add(mesh);
  const key = new PointLight("#fff0d8", 26, 0, 1.7);
  const accent = new PointLight(icon.light, 40, 0, 1.7);
  scene.add(model, key, accent);

  let pointer: Point | null = null;
  let wanted = reducedMotion ? 1 : 0;
  let assembled = 0;
  const lean = { x: 0, y: 0 };
  const position = new Vector3();
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const size = new Vector3();

  return {
    scene,
    camera: view.camera,
    look: { exposure: 1.1, bloom: 0.9, threshold: 1.1 },
    resize(pixelsWide, pixelsHigh) {
      view.resize(pixelsWide, pixelsHigh);
      const scale = Math.min(pixelsWide / width, pixelsHigh / height) / PIXELS_PER_UNIT;
      model.scale.setScalar(scale * 0.74);
      key.position.set(-1.2, 1.8, 2.4);
      accent.position.set(1.6, -1.2, 1.4);
    },
    receive(message: StageMessage) {
      if (message.type === "progress") wanted = message.value;
      if (message.type === "pointer") pointer = message.at && !reducedMotion ? view.toWorld(message.at) : null;
    },
    update(dt, time) {
      assembled = Math.min(1, Math.max(0, assembled + Math.sign(wanted - assembled) * (dt / ASSEMBLY_SECONDS)));
      lean.x = ease(lean.x, Math.max(-1.4, Math.min(1.4, (pointer?.x ?? 0) * 0.35)), 5, dt);
      lean.y = ease(lean.y, Math.max(-1, Math.min(1, (pointer?.y ?? 0) * 0.35)), 5, dt);
      model.rotation.set(-lean.y * 0.6 + 0.08, lean.x * 0.75 + Math.sin(time * 0.6) * 0.32 - 0.28, 0);
      model.position.y = Math.sin(time * 0.9) * 0.05;

      voxels.forEach((voxel, i) => {
        const { x, y } = pixels[i];
        const arrived = smooth(voxel.order * 0.62, voxel.order * 0.62 + 0.38, assembled);
        position.copy(voxel.at);
        const angle = icon.play(position, x, y, time);
        position.addScaledVector(voxel.scatter, (1 - arrived) ** 2);
        turn.setFromAxisAngle(AXIS_Z, angle + (1 - arrived) * 5);
        size.setScalar(0.02 + arrived * 0.98);
        mesh.setMatrixAt(i, matrix.compose(position, turn, size));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

/** Turns a voxel around a pivot given in pixels of the icon. */
function rotateAround(at: Vector3, pivot: { x: number; y: number }, angle: number) {
  const [dx, dy] = [at.x - pivot.x, at.y - pivot.y];
  at.x = pivot.x + dx * Math.cos(angle) - dy * Math.sin(angle);
  at.y = pivot.y + dx * Math.sin(angle) + dy * Math.cos(angle);
}

const featherSize = { width: FEATHER[0].length, height: FEATHER.length };
const NIB = { x: 2 - featherSize.width / 2, y: featherSize.height / 2 - 33 };
const isInk = (x: number, y: number) => (y >= 27 && x >= 14) || y >= 34;
/** When the pen passes over a pixel of ink, from the first loop back to the nib. */
const strokeOrder = (x: number, y: number) => (y >= 34 ? 0.5 + ((21 - x) / 21) * 0.5 : ((y - 27) / 7) * 0.5);

/** Feather writes what you say: a voice wave runs through the plume and comes out as ink. */
export const createFeatherStage = (context: StageContext) =>
  createVoxelStage(
    {
      rows: FEATHER,
      shades: ["#33345a", "#4c4d86", "#6d6cb4", "#a09ce6", "#e6d7bd", "#fff0cf", "#fff8e8"],
      tint: (x, y) => (isInk(x, y) ? `#${context.assets.tones.accent.getHexString()}` : null),
      metalness: 0.35,
      light: "#8f7bff",
      play(at, x, y, time) {
        if (isInk(x, y)) {
          const written = (time * 0.42) % 1.5;
          at.z += Math.exp(-(((strokeOrder(x, y) - written) * 9) ** 2)) * 5;
          return 0;
        }
        const reach = Math.hypot(x, featherSize.height - y) / 50;
        const speaking = 0.55 + 0.45 * Math.sin(time * 0.9);
        at.z += Math.sin(reach * 17 - time * 5.5) * reach * 3.4 * speaking;
        const angle = Math.sin(time * 2.6) * 0.045 + Math.sin(time * 5.1) * 0.014;
        rotateAround(at, NIB, angle);
        return angle;
      },
    },
    context,
  );

const scissorsSize = { width: SCISSORS[0].length, height: SCISSORS.length };
const SCREW = { x: 25 - scissorsSize.width / 2, y: scissorsSize.height / 2 - 29.5 };
const isUprightBlade = (x: number, y: number) => {
  if (y < 12) return true;
  if (y < 28) return x >= 24;
  return x < 30 && !(y < 32 && x < 23);
};
const isHandle = (x: number, y: number) => (isUprightBlade(x, y) ? y < 13 : x < 18 && y < 27);

/** FirstCut snips: two quick cuts, then a pause, like someone trimming a take. */
export const createScissorsStage = (context: StageContext) =>
  createVoxelStage(
    {
      rows: SCISSORS,
      shades: ["#5d6672", "#8f9aa8", "#c6cfda", "#ffffff"],
      tint: (x, y) => (isHandle(x, y) ? "#ff6a2b" : null),
      metalness: 0.75,
      light: "#ff6a2b",
      play(at, x, y, time) {
        const beat = (time * 0.75) % 2;
        const closing = beat < 1.1 ? Math.max(0, Math.sin(beat * 1.82 * Math.PI)) ** 0.8 : 0;
        const upright = isUprightBlade(x, y);
        const angle = closing * (upright ? 0.24 : -0.36);
        rotateAround(at, SCREW, angle);
        at.z += upright ? 0.9 : -0.9;
        return angle;
      },
    },
    context,
  );
