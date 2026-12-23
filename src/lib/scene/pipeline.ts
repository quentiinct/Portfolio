import {
  AdditiveBlending,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { Look } from "./stage";

const LEVELS = 6;
const GLOW_MARGIN = 90;

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** `used` is the part of the texture this frame wrote to: targets are shared and only grow. */
const SAMPLE = /* glsl */ `
uniform sampler2D map; uniform vec2 used; uniform vec2 texel;
varying vec2 vUv;
vec4 at(vec2 shift) { return texture2D(map, clamp(vUv * used + shift * texel, vec2(0.0), used - 0.5 * texel)); }`;

const DOWN = /* glsl */ `${SAMPLE}
uniform float threshold;
void main() {
  vec4 sum = at(vec2(0.0)) * 4.0 + at(vec2(1.0)) + at(vec2(-1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0));
  vec3 color = min(sum.rgb / 8.0, vec3(24.0));
  float peak = max(color.r, max(color.g, color.b));
  gl_FragColor = vec4(color * (threshold > 0.0 ? smoothstep(threshold, threshold * 2.2, peak) : 1.0), 1.0);
}`;

const UP = /* glsl */ `${SAMPLE}
void main() {
  vec3 sum = at(vec2(-2.0, 0.0)).rgb + at(vec2(2.0, 0.0)).rgb + at(vec2(0.0, -2.0)).rgb + at(vec2(0.0, 2.0)).rgb;
  sum += 2.0 * (at(vec2(-1.0, 1.0)).rgb + at(vec2(1.0)).rgb + at(vec2(1.0, -1.0)).rgb + at(vec2(-1.0)).rgb);
  gl_FragColor = vec4(sum / 12.0, 1.0);
}`;

/** Film-like response, then transparency: the page shows through wherever nothing was drawn. */
const COMPOSE = /* glsl */ `${SAMPLE}
uniform sampler2D glow; uniform vec2 glowUsed; uniform float exposure; uniform float bloom; uniform float seed; uniform vec2 margin;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec4 drawn = at(vec2(0.0));
  // Light never reaches the border: a glow cut in a straight line gives the trick away.
  vec2 inset = smoothstep(vec2(0.0), margin, min(vUv, 1.0 - vUv));
  vec3 color = film((drawn.rgb + texture2D(glow, vUv * glowUsed).rgb * bloom * inset.x * inset.y) * exposure);
  color = mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
  float grain = fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  float peak = max(color.r, max(color.g, color.b));
  color += grain * 0.02 * smoothstep(0.0, 0.1, peak);
  gl_FragColor = vec4(color, max(clamp(drawn.a, 0.0, 1.0), max(color.r, max(color.g, color.b))));
}`;

function pass(fragmentShader: string, uniforms: Record<string, unknown>, additive = false) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms: Object.fromEntries(
      Object.entries({ map: null, used: new Vector2(1, 1), texel: new Vector2(), ...uniforms }).map(([name, value]) => [
        name,
        { value },
      ]),
    ),
    depthTest: false,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NoBlending,
  });
}

/** Draws a scene with antialiasing and bloom, on a transparent ground. */
export function createPipeline(renderer: WebGLRenderer) {
  const drawing = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  const levels = Array.from(
    { length: LEVELS },
    () =>
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        depthBuffer: false,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
      }),
  );
  const down = pass(DOWN, { threshold: 0 });
  const up = pass(UP, {}, true);
  const compose = pass(COMPOSE, { glow: null, glowUsed: new Vector2(1, 1), exposure: 1, bloom: 0, seed: 0, margin: new Vector2() });
  const quad = new Mesh(new PlaneGeometry(2, 2), down);
  quad.frustumCulled = false;
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new Vector2(1, 1);

  const part = (length: number, level: number) => Math.max(1, Math.ceil(length / 2 ** (level + 1)));

  function grow(width: number, height: number) {
    if (width <= size.x && height <= size.y) return;
    size.set(Math.max(width, size.x), Math.max(height, size.y));
    drawing.setSize(size.x, size.y);
    levels.forEach((target, level) => target.setSize(part(size.x, level), part(size.y, level)));
    renderer.setSize(size.x, size.y, false);
  }

  function draw(
    material: ShaderMaterial,
    source: { texture: Texture; width: number; height: number },
    used: [number, number],
    target: WebGLRenderTarget | null,
    area: [number, number],
  ) {
    material.uniforms.map.value = source.texture;
    material.uniforms.used.value.set(used[0] / source.width, used[1] / source.height);
    material.uniforms.texel.value.set(1 / source.width, 1 / source.height);
    quad.material = material;
    if (target) target.viewport.set(0, 0, ...area);
    else renderer.setViewport(0, 0, ...area);
    renderer.setRenderTarget(target);
    renderer.render(quad, flat);
  }

  return {
    drawing,
    /** Leaves the picture in the bottom left corner of the renderer's canvas. */
    render(scene: Scene, camera: Camera, width: number, height: number, look: Look) {
      grow(width, height);
      const areas = levels.map((_, level): [number, number] => [part(width, level), part(height, level)]);

      renderer.autoClear = true;
      drawing.viewport.set(0, 0, width, height);
      renderer.setRenderTarget(drawing);
      renderer.render(scene, camera);

      down.uniforms.threshold.value = look.threshold;
      levels.forEach((target, level) => {
        const source = level === 0 ? drawing : levels[level - 1];
        draw(down, source, level === 0 ? [width, height] : areas[level - 1], target, areas[level]);
        down.uniforms.threshold.value = 0;
      });
      renderer.autoClear = false;
      for (let level = LEVELS - 1; level > 0; level--) {
        draw(up, levels[level], areas[level], levels[level - 1], areas[level - 1]);
      }

      renderer.autoClear = true;
      compose.uniforms.glow.value = levels[0].texture;
      compose.uniforms.glowUsed.value.set(areas[0][0] / levels[0].width, areas[0][1] / levels[0].height);
      compose.uniforms.margin.value.set(Math.min(0.3, GLOW_MARGIN / width), Math.min(0.3, GLOW_MARGIN / height));
      compose.uniforms.exposure.value = look.exposure;
      compose.uniforms.bloom.value = look.bloom / LEVELS;
      compose.uniforms.seed.value = (compose.uniforms.seed.value + 7.13) % 100;
      draw(compose, drawing, [width, height], null, [width, height]);
    },
    canvasHeight: () => size.y,
    dispose() {
      [drawing, ...levels].forEach((target) => target.dispose());
      [down, up, compose].forEach((material) => material.dispose());
      quad.geometry.dispose();
    },
  };
}
