import { AdditiveBlending, BufferAttribute, BufferGeometry, PerspectiveCamera, PointLight, Points, PointsMaterial, type Scene } from "three";
import { createRandom, type SharedAssets } from "../assets";
import { createGuilloche, type Ring } from "../guilloche";
import type { Point, StageMessage } from "../messages";
import { ease, mix, smooth } from "../stage";

const FOV = 24;
const DISTANCE = 24;
export const VIEW_HEIGHT = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
const REFERENCE_WIDTH = 16.3;
const TALL_ASPECT = 0.9;
const INTRO_SECONDS = 2.2;
const DUST = 260;

export type Placement = { x: number; y: number; size: number };

/** What every hero object shares: the camera, the light that follows the visitor, the rosette, the dust. */
export function createHeroFrame(
  scene: Scene,
  { assets, rings, wide, tall, reducedMotion }: { assets: SharedAssets; rings: readonly Ring[]; wide: Placement; tall: Placement; reducedMotion: boolean },
) {
  const camera = new PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.z = DISTANCE;
  const rosette = createGuilloche(rings, assets.tones.accent, 0.17);
  rosette.lines.position.z = -2.6;
  const random = createRandom(41);
  const positions = new Float32Array(DUST * 3).map((_, i) => (random() - 0.5) * [26, 15, 14][i % 3]);
  const dust = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(positions, 3)),
    new PointsMaterial({ color: "#ffdca6", size: 0.035, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }),
  );
  const lamp = new PointLight("#ffe2b0", 0, 0, 1.6);
  scene.add(rosette.lines, dust, lamp);

  let view = { width: 1, height: 1, unitsWide: 1, tall: false };
  let pointer: Point = { x: 0, y: 0 };
  const state = { intro: reducedMotion ? 1 : 0, progress: 0, scrolled: 0, lean: { x: 0, y: 0 }, x: 0, y: 0, scale: 1 };

  return {
    camera,
    state,
    rosette,
    /** Position of the pointer in the plane of the object, in world units. */
    pointerInWorld: () => ({ x: pointer.x * view.unitsWide * 0.5, y: -pointer.y * VIEW_HEIGHT * 0.5 }),
    isTall: () => view.tall,
    resize(width: number, height: number) {
      const aspect = width / height;
      view = { width, height, unitsWide: VIEW_HEIGHT * aspect, tall: aspect < TALL_ASPECT };
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    receive(message: StageMessage) {
      if (message.type === "progress") state.scrolled = message.value;
      if (message.type === "pointer" && message.at) {
        pointer = { x: (message.at.x / view.width) * 2 - 1, y: (message.at.y / view.height) * 2 - 1 };
      }
    },
    update(dt: number, time: number) {
      state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
      state.progress = reducedMotion ? 0 : ease(state.progress, state.scrolled, 9, dt);
      state.lean.x = ease(state.lean.x, reducedMotion ? 0 : pointer.x, 4, dt);
      state.lean.y = ease(state.lean.y, reducedMotion ? 0 : pointer.y, 4, dt);
      const place = view.tall ? tall : wide;
      state.scale = place.size * (view.tall ? Math.min(view.unitsWide / 6.7, 0.88) : Math.min(view.unitsWide / REFERENCE_WIDTH, 1.06));
      state.x = (place.x - 0.5) * view.unitsWide;
      state.y = (0.5 - place.y) * VIEW_HEIGHT;
      const arrived = smooth(0, 1, state.intro);
      rosette.lines.position.x = state.x;
      rosette.lines.position.y = state.y;
      rosette.lines.scale.setScalar(state.scale);
      rosette.lines.rotation.set(state.lean.y * 0.1, state.lean.x * 0.12, time * 0.02 + state.progress * 0.9);
      const { uniforms } = rosette;
      uniforms.time.value = time;
      uniforms.drawn.value = smooth(0.15, 1, state.intro);
      uniforms.clearing.value = view.tall ? [0, 2] : [-1, 0];
      uniforms.pull.value = [state.lean.x * 0.5, -state.lean.y * 0.4];
      dust.rotation.y = time * 0.012 + state.lean.x * 0.05;
      dust.position.y = state.progress * 1.4;
      lamp.position.set(pointer.x * view.unitsWide * 0.5, -pointer.y * VIEW_HEIGHT * 0.5, 5.5);
      lamp.intensity = 46 * smooth(0.2, 1, state.intro);
      scene.environmentIntensity = mix(0.03, 1, arrived);
    },
    dispose() {
      rosette.dispose();
      dust.geometry.dispose();
      dust.material.dispose();
    },
  };
}
