import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  LineSegments,
  OneFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  type Color,
} from "three";

export type Ring = {
  radius: number;
  depth: number;
  petals: number;
  /** How the petals themselves swell and shrink around the ring. */
  swell: number;
  curves: number;
};

const SEGMENTS = 720;

const VERTEX = /* glsl */ `
attribute vec4 shape;  // radius, depth, petals, swell
attribute vec2 curve;  // angle along the curve, rank of the curve
uniform float time; uniform float drawn; uniform float pulse; uniform vec2 clearing; uniform vec2 pull;
varying float vShade;
const float TAU = 6.28318530718;
void main() {
  float angle = curve.x * TAU;
  float weave = sin(angle * shape.z + curve.y * TAU + time * 0.22);
  float breath = 0.55 + 0.45 * sin(angle * shape.w - time * 0.16 + curve.y * 1.4);
  float radius = shape.x * (1.0 + 0.035 * pulse) + shape.y * weave * breath * (1.0 + pulse);
  vec2 at = vec2(cos(angle), sin(angle)) * radius;
  at += pull * exp(-dot(at - pull * 3.0, at - pull * 3.0) * 0.5) * 0.5;
  // A glint travels along the engraving.
  float glint = pow(0.5 + 0.5 * sin(angle * 2.0 - time * 0.7 + curve.y * 5.0 + shape.x), 10.0);
  float edge = smoothstep(drawn * 1.12, drawn * 1.12 - 0.12, fract(curve.x + curve.y * 0.25));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 0.0, 1.0);
  // Quieter on the side of the stage where the page has text to read.
  float side = dot(gl_Position.xy / gl_Position.w, clearing);
  float quiet = mix(1.0, smoothstep(0.62, -0.12, side), 0.92 * min(1.0, length(clearing)));
  vShade = edge * quiet * (0.32 + 1.5 * glint + 0.7 * pulse);
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 tint; uniform float strength; varying float vShade;
void main() { gl_FragColor = vec4(tint * vShade * strength, vShade * strength * 0.4); }`;

/**
 * A guilloche rosette: the woven line work engraved on banknotes and
 * certificates because it is hard to copy. Security printing, drawn live.
 */
export function createGuilloche(rings: readonly Ring[], tint: Color, strength: number) {
  const vertices = rings.reduce((sum, ring) => sum + ring.curves * SEGMENTS * 2, 0);
  const shape = new Float32Array(vertices * 4);
  const curve = new Float32Array(vertices * 2);
  let vertex = 0;
  for (const { radius, depth, petals, swell, curves } of rings) {
    for (let rank = 0; rank < curves; rank++) {
      for (let segment = 0; segment < SEGMENTS * 2; segment++) {
        shape.set([radius, depth, petals, swell], vertex * 4);
        curve.set([((segment + 1) >> 1) / SEGMENTS, rank / curves], vertex * 2);
        vertex++;
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute("shape", new BufferAttribute(shape, 4));
  geometry.setAttribute("curve", new BufferAttribute(curve, 2));

  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      time: { value: 0 },
      drawn: { value: 1 },
      pulse: { value: 0 },
      clearing: { value: [0, 0] },
      pull: { value: [0, 0] },
      tint: { value: tint },
      strength: { value: strength },
    },
    // Not flagged transparent: crystal only bends what belongs to the opaque pass.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: SrcAlphaFactor,
    blendDstAlpha: OneFactor,
    depthWrite: false,
  });
  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 1;
  return { lines, uniforms: material.uniforms, dispose: () => (geometry.dispose(), material.dispose()) };
}
