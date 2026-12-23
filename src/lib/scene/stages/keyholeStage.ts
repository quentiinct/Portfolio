import {
  AdditiveBlending,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  PointLight,
  Scene,
  ShaderMaterial,
  Shape,
  Vector2,
} from "three";
import { createGuilloche } from "../guilloche";
import type { Point, StageMessage } from "../messages";
import { Spring } from "../spring";
import { PIXELS_PER_UNIT, createPixelCamera, ease, type Stage, type StageContext } from "../stage";

/** The keyhole, in units: a round head over a flared slot. */
const HOLE = { head: 0.42, headY: 0.36, neck: 0.17, foot: 0.31, footY: -0.95 };

/** Push given to the light when the address is copied: it peaks near 1, then settles in two seconds. */
const SURGE = 9;

/** Below these widths the page stacks, then tightens: same values as Contact.module.css. */
const STACKED = 1024;
const PHONE = 600;

/** Where the door stands on the stage, in pixels. */
function placeDoor(width: number, height: number): Point & { scale: number } {
  if (width < PHONE) return { x: width / 2, y: 210, scale: 0.72 };
  if (width < STACKED) return { x: width / 2, y: 280, scale: 0.95 };
  return { x: width * 0.76, y: height * 0.5, scale: Math.min(1.25, height / 640) };
}

const VERTEX = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Light shafts: each point adds up how much of the hole it sees on its way to the lamp. */
const RAYS = /* glsl */ `
uniform float time; uniform float open; uniform vec2 lamp; uniform vec3 far; uniform vec3 near; varying vec2 vAt;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float hole(vec2 p) {
  float head = smoothstep(${HOLE.head.toFixed(2)}, ${(HOLE.head - 0.03).toFixed(2)}, length(p - vec2(0.0, ${HOLE.headY})));
  float t = clamp((${HOLE.headY} - p.y) / ${(HOLE.headY - HOLE.footY).toFixed(2)}, 0.0, 1.0);
  float half_ = mix(${HOLE.neck}, ${HOLE.foot}, t);
  float slot = smoothstep(half_, half_ - 0.03, abs(p.x)) * step(${HOLE.footY}, p.y) * step(p.y, ${HOLE.headY});
  return max(head, slot);
}
void main() {
  float reach = length(vAt - lamp);
  float sum = 0.0;
  float jitter = hash(vAt * 91.7 + fract(time)) ;
  for (int i = 0; i < 44; i++) {
    float t = (float(i) + jitter) / 44.0;
    sum += hole(mix(vAt, lamp, t)) * (1.0 - t * 0.35);
  }
  float shafts = sum / 44.0;
  float angle = atan(vAt.y - lamp.y, vAt.x - lamp.x);
  float streaks = pow(noise(vec2(angle * 9.0 + time * 0.05, reach * 0.12)), 2.0) + 0.6 * pow(noise(vec2(angle * 23.0 - time * 0.08, 3.0)), 3.0);
  float smoke = 0.35 + 1.9 * streaks * (0.7 + 0.6 * noise(vec2(angle * 4.0, reach * 0.6 - time * 0.25)));
  float light = shafts * smoke * 6.0 / (1.0 + reach * reach * 0.03);
  float inside = hole(vAt);
  vec3 warm = mix(far, near, clamp(light * 1.2, 0.0, 1.0));
  vec3 color = warm * light * 0.95 + mix(near, vec3(1.0), 0.55) * inside * 5.5;
  // Motes crossing the beam.
  vec2 cell = vAt * 5.0 + vec2(time * 0.16, -time * 0.1);
  float mote = step(0.985, hash(floor(cell))) * smoothstep(0.16, 0.0, length(fract(cell) - 0.5));
  color += warm * mote * light * 4.0;
  gl_FragColor = vec4(color * open, 0.0);
}`;

/** The last way in: light pouring through a keyhole, following the visitor. */
export function createKeyholeStage({ assets, reducedMotion }: StageContext): Stage {
  const scene = new Scene();
  scene.environment = assets.studio;
  scene.environmentIntensity = 0.75;
  const view = createPixelCamera(20);
  const door = new Group();
  scene.add(door);

  const outline = Array.from({ length: 200 }, (_, i) => {
    const angle = (i / 200) * Math.PI * 2;
    const radius = 1 + 0.07 * Math.cos(8 * angle) + 0.05 * Math.cos(4 * angle);
    return new Vector2(Math.cos(angle) * radius * 1.12, Math.sin(angle) * radius * 1.85 - 0.18);
  });
  const plateShape = new Shape(outline);
  const cutout = new Path();
  cutout.moveTo(HOLE.neck, HOLE.headY - 0.36);
  cutout.absarc(0, HOLE.headY, HOLE.head, -Math.PI / 2 + 0.42, Math.PI * 1.5 - 0.42, false);
  cutout.lineTo(-HOLE.foot, HOLE.footY);
  cutout.lineTo(HOLE.foot, HOLE.footY);
  cutout.closePath();
  plateShape.holes.push(cutout);
  const plateGeometry = new ExtrudeGeometry(plateShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.07,
    bevelSegments: 5,
    curveSegments: 40,
  });
  door.add(new Mesh(plateGeometry, assets.materials.brass));

  const engraving = createGuilloche(
    [
      { radius: 2.5, depth: 0.4, petals: 18, swell: 6, curves: 14 },
      { radius: 3.6, depth: 0.55, petals: 28, swell: 8, curves: 14 },
    ],
    assets.tones.flame[0],
    0.12,
  );
  engraving.lines.position.z = -0.3;
  door.add(engraving.lines);

  const backlight = new Mesh(
    new PlaneGeometry(1.6, 2.6),
    new MeshBasicMaterial({ color: new Color("#fff1e6").multiplyScalar(2.6) }),
  );
  backlight.position.set(0, -0.2, -0.5);
  door.add(backlight);

  const raysMaterial = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: RAYS,
    uniforms: { time: { value: 0 }, open: { value: 0 }, lamp: { value: new Vector2() }, far: { value: assets.tones.flame[0] }, near: { value: assets.tones.flame[1] } },
    transparent: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const rays = new Mesh(new PlaneGeometry(1, 1), raysMaterial);
  rays.renderOrder = 5;
  scene.add(rays);
  const rim = new PointLight("#ffffff", 16, 0, 1.7);
  rim.color = assets.tones.flame[1];
  door.add(rim);

  let pointer: Point | null = null;
  let entered = reducedMotion ? 1 : 0;
  /** A burst of light when the visitor takes the address with them. */
  const surge = new Spring(0, 16, 4.6);
  const lamp = { x: 0, y: 0.3 };
  let opening = 0;

  return {
    scene,
    camera: view.camera,
    /** The surge spills over the plate and lights up the page around it. */
    get look() {
      const light = Math.max(0, surge.value);
      return { exposure: 1 + light * 0.45, bloom: 1.5 + light * 4.5, threshold: 1.2 };
    },
    resize(width, height) {
      view.resize(width, height);
      const { x, y, scale } = placeDoor(width, height);
      const at = view.toWorld({ x, y });
      door.position.set(at.x, at.y, 0);
      door.scale.setScalar(scale);
      // The engraving fades on the side where the page writes.
      engraving.uniforms.clearing.value = width < STACKED ? [0, -1.5] : [-0.9, 0];
      // The quad is centred on the hole and large enough to cover the stage from there.
      rays.position.set(at.x, at.y, 0.25);
      rays.scale.setScalar(scale);
      const [w, h] = [(2 * width) / PIXELS_PER_UNIT / scale, (2 * height) / PIXELS_PER_UNIT / scale];
      rays.geometry.dispose();
      rays.geometry = new PlaneGeometry(w, h);
    },
    receive(message: StageMessage) {
      if (message.type === "progress") entered = message.value;
      if (message.type === "poke" && !reducedMotion) surge.velocity += SURGE;
      if (message.type === "pointer") pointer = message.at && !reducedMotion ? view.toWorld(message.at) : null;
    },
    update(dt, time) {
      const aim = pointer ? { x: (pointer.x - door.position.x) * -0.16, y: (pointer.y - door.position.y) * -0.16 } : null;
      const idle = { x: Math.sin(time * 0.35) * 0.35, y: 0.25 + Math.sin(time * 0.27) * 0.25 };
      lamp.x = ease(lamp.x, Math.max(-0.9, Math.min(0.9, aim?.x ?? idle.x)), 3, dt);
      lamp.y = ease(lamp.y, Math.max(-0.7, Math.min(0.9, aim?.y ?? idle.y)), 3, dt);
      const { uniforms } = raysMaterial;
      uniforms.time.value = time;
      opening = ease(opening, entered, 1.8, dt);
      surge.step(dt);
      uniforms.open.value = opening * (1 + Math.max(0, surge.value));
      uniforms.lamp.value.set(lamp.x, lamp.y);
      door.rotation.set(lamp.y * 0.1, -lamp.x * 0.16, 0);
      rim.position.set(lamp.x * -2.4, lamp.y * -2 + 0.4, 1.3);
      rim.intensity = 3 + uniforms.open.value * 5;
      engraving.uniforms.time.value = time * 1.4;
      engraving.uniforms.drawn.value = opening;
      engraving.uniforms.pulse.value = Math.max(0, surge.value) * 0.6;
    },
    dispose() {
      engraving.dispose();
      raysMaterial.dispose();
      backlight.material.dispose();
    },
  };
}
