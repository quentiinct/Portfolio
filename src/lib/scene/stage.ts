import { PerspectiveCamera, type Scene } from "three";
import type { SharedAssets } from "./assets";
import type { Point, StageMessage } from "./messages";

export type Look = { exposure: number; bloom: number; threshold: number };

export type StageContext = {
  assets: SharedAssets;
  reducedMotion: boolean;
};

/** One 3D scene of the page. The engine sizes it, feeds it messages and draws it. */
export type Stage = {
  scene: Scene;
  camera: PerspectiveCamera;
  look: Look;
  resize(width: number, height: number): void;
  receive(message: StageMessage): void;
  /** `time` stands still when the visitor asked for less motion. */
  update(dt: number, time: number): void;
  dispose(): void;
};

/** CSS pixels per world unit, for the stages laid out by the page. */
export const PIXELS_PER_UNIT = 100;

/** A camera for which one unit is always a hundred CSS pixels in the plane z = 0. */
export function createPixelCamera(fov = 22) {
  const camera = new PerspectiveCamera(fov, 1, 0.5, 80);
  let size = { width: 1, height: 1 };
  return {
    camera,
    resize(width: number, height: number) {
      size = { width, height };
      camera.aspect = width / height;
      camera.position.z = height / PIXELS_PER_UNIT / 2 / Math.tan((fov * Math.PI) / 360);
      camera.far = camera.position.z + 40;
      camera.updateProjectionMatrix();
    },
    toWorld: ({ x, y }: Point): Point => ({
      x: (x - size.width / 2) / PIXELS_PER_UNIT,
      y: (size.height / 2 - y) / PIXELS_PER_UNIT,
    }),
  };
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Moves towards a target at a pace that doesn't depend on the frame rate. */
export const ease = (value: number, target: number, speed: number, dt: number) =>
  target + (value - target) * Math.exp(-speed * dt);
