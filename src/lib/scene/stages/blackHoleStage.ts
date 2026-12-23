import { CanvasTexture, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2 } from "three";
import type { Point, StageMessage } from "../messages";
import { ease, smooth, type Stage, type StageContext } from "../stage";

const VERTEX = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * Light bent by a black hole, ray by ray. Lengths are in Schwarzschild radii:
 * the horizon is at 1, light circles at 1.5, matter orbits from 2.6 outwards.
 */
const FRAGMENT = /* glsl */ `
uniform float aspect; uniform vec2 centre; uniform float unit; uniform vec2 view; uniform float time;
uniform float shown; uniform float dive; uniform float flare; uniform int steps; uniform vec3 rim; uniform vec3 gold; uniform vec3 hot; uniform sampler2D headline; uniform float hasHeadline;
varying vec2 vAt;
const float FAR = 15.0; const float INNER = 2.6; const float OUTER = 8.4; const float REACH = 11.5;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float gas(vec2 at, float r, float t) {
  float turn = -t * 5.2 / pow(r, 1.5);
  float c = cos(turn), s = sin(turn);
  vec2 q = mat2(c, -s, s, c) * at;
  float streaks = noise(vec3(normalize(q) * 2.6, r * 5.5));
  streaks = 0.55 * streaks + 0.3 * noise(vec3(normalize(q) * 6.0, r * 13.0)) + 0.15 * noise(vec3(q * 2.2, r * 26.0));
  return streaks;
}
/** Colour and density of the disc where a ray crosses it. */
vec4 disc(vec3 at, vec3 ray) {
  float r = length(at.xz);
  if (r < INNER || r > OUTER) return vec4(0.0);
  float depth = (r - INNER) / (OUTER - INNER);
  // The gas is wound up by its own rotation: two copies take turns so it never frays.
  float cycle = 9.0; float a = mod(time, cycle), b = mod(time + cycle * 0.5, cycle);
  float streaks = mix(gas(at.xz, r, a), gas(at.xz, r, b), abs(a / cycle * 2.0 - 1.0));
  float body = smoothstep(0.0, 0.07, depth) * pow(1.0 - depth, 1.35);
  float density = clamp(body * (0.25 + 1.9 * pow(streaks, 1.6)), 0.0, 1.0);
  vec3 along = normalize(vec3(-at.z, 0.0, at.x));
  float beam = pow(clamp(1.0 + 0.5 * dot(along, -ray), 0.2, 2.0), 2.1);
  float heat = body * beam * (0.4 + streaks);
  vec3 colour = mix(rim, gold, smoothstep(0.05, 0.5, heat));
  colour = mix(colour, hot, smoothstep(0.5, 1.5, heat));
  return vec4(colour * heat * 1.55 * (1.0 + flare * 1.6 * exp(-pow((r - INNER) - (1.0 - flare) * 6.0, 2.0))), density);
}
float stars(vec2 p) {
  vec2 cell = floor(p * 26.0); vec2 within = fract(p * 26.0) - 0.5;
  float seed = hash(vec3(cell, 3.0));
  vec2 shift = vec2(hash(vec3(cell, 5.0)), hash(vec3(cell, 7.0))) - 0.5;
  return step(0.965, seed) * smoothstep(0.09, 0.0, length(within - shift * 0.7)) * (0.4 + 2.0 * hash(vec3(cell, 9.0)));
}
void main() {
  vec2 s = (vAt - centre) * vec2(aspect, 1.0) / unit;
  float away = length(s);
  float influence = 1.0 - smoothstep(REACH * 0.62, REACH, away);
  vec3 colour = vec3(0.0); float cover = 0.0; bool swallowed = false; vec2 seen = s;

  if (influence > 0.0) {
    // Camera in front of the hole, then the whole scene is tipped.
    float cp = cos(view.x), sp = sin(view.x), cr = cos(view.y), sr = sin(view.y);
    mat3 tip = mat3(1,0,0, 0,cp,sp, 0,-sp,cp); mat3 roll = mat3(cr,sr,0, -sr,cr,0, 0,0,1);
    mat3 turn = roll * tip;
    vec3 origin = vec3(0.0, 0.0, FAR);
    vec3 ray = normalize(vec3(s, -FAR));
    vec3 p = turn * origin, v = turn * ray;
    vec3 momentum = cross(p, v); float h2 = dot(momentum, momentum);
    p += v * (FAR - 11.0);
    // The loop only notes where the ray meets the disc. Shading it here would make
    // some drivers unroll the whole thing and compile for many seconds.
    vec3 hits[3]; vec3 rays[3]; int met = 0;
    for (int i = 0; i < 90; i++) {
      if (i >= steps || met > 2) break;
      float r = length(p);
      if (r < 1.0) { swallowed = true; break; }
      if (r > 13.0 && dot(p, v) > 0.0) break;
      float stride = clamp(r * 0.13, 0.05, 0.9);
      v += -1.5 * h2 * p / pow(r, 5.0) * stride;
      vec3 next = p + v * stride;
      if (p.y * next.y < 0.0) {
        vec3 at = mix(p, next, p.y / (p.y - next.y));
        float reachOut = length(at.xz);
        if (reachOut > INNER && reachOut < OUTER) {
          if (met == 0) { hits[0] = at; rays[0] = v; } else if (met == 1) { hits[1] = at; rays[1] = v; } else { hits[2] = at; rays[2] = v; }
          met++;
        }
      }
      p = next;
    }
    for (int i = 0; i < 3; i++) {
      if (i >= met) break;
      vec4 hit = disc(hits[i], normalize(rays[i]));
      colour += (1.0 - cover) * hit.rgb * hit.a;
      cover += (1.0 - cover) * hit.a;
    }
    vec3 back = transpose(turn) * p, direction = transpose(turn) * v;
    float reach = (-20.0 - back.z) / min(direction.z, -0.02);
    seen = mix((back.xy + direction.xy * reach) / (1.0 + 20.0 / FAR), s, smoothstep(REACH * 0.6, REACH * 0.95, away));
    if (swallowed) cover = 1.0;
  }

  vec2 screen = seen * unit / vec2(aspect, 1.0) + centre;
  float open = swallowed ? 0.0 : 1.0 - cover;
  vec3 behind = vec3(1.0, 0.9, 0.75) * stars(seen * 0.16) * 0.9;
  // Fainter behind the words.
  behind *= mix(0.4, 1.0, mix(smoothstep(-0.5, 0.15, vAt.x), smoothstep(0.1, -0.25, vAt.y), step(aspect, 0.9)));
  float letters = 0.0;
  if (hasHeadline > 0.5 && abs(screen.x) < 1.0 && abs(screen.y) < 1.0) letters = texture2D(headline, vec2(0.5 + screen.x * 0.5, 0.5 - screen.y * 0.5)).a;
  // At rest the name stays straight; it only gives way as the visitor falls in.
  float pullOnPage = influence * dive;
  behind = mix(behind, vec3(1.25, 1.12, 0.95), letters * pullOnPage);
  colour += behind * open;
  colour *= shown;
  // Inside its reach the hole replaces the page, so the bent letters hide the straight ones.
  float solid = max(cover, pullOnPage) * shown;
  gl_FragColor = vec4(colour + vec3(0.0064, 0.0070, 0.0101) * solid * open, max(solid, letters * pullOnPage * open));
}`;

/** Under this height, in pixels, a phone counts as short: HeroScreen.module.css moves its stand-ins too. */
const SHORT_PHONE = 740;

/** The way in with no way out: a black hole that bends the page around it. */
export function createBlackHoleStage({ assets, reducedMotion }: StageContext): Stage {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      aspect: { value: 1 },
      centre: { value: new Vector2() },
      unit: { value: 0.1 },
      view: { value: new Vector2() },
      time: { value: 0 },
      shown: { value: 0 },
      dive: { value: 0 },
      flare: { value: 0 },
      steps: { value: 90 },
      rim: { value: assets.tones.disc[0] },
      gold: { value: assets.tones.disc[1] },
      hot: { value: assets.tones.disc[2] },
      headline: { value: null },
      hasHeadline: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);

  let size = { width: 1, height: 1 };
  let pointer: Point = { x: 0, y: 0 };
  let scrolled = 0;
  let progress = 0;
  let intro = reducedMotion ? 1 : 0;
  let flare = 0;
  const lean = { x: 0, y: 0 };

  function forgetHeadline() {
    const map = material.uniforms.headline.value as CanvasTexture<ImageBitmap> | null;
    if (!map) return;
    map.image.close();
    map.dispose();
  }

  return {
    scene,
    camera,
    look: { exposure: 1, bloom: 1, threshold: 1 },
    resize(width, height) {
      size = { width, height };
      material.uniforms.aspect.value = width / height;
    },
    receive(message: StageMessage) {
      if (message.type === "progress") scrolled = message.value;
      if (message.type === "pointer" && message.at) {
        pointer = { x: (message.at.x / size.width) * 2 - 1, y: (message.at.y / size.height) * 2 - 1 };
      }
      if (message.type === "poke") flare = 1;
      if (message.type === "headline") {
        forgetHeadline();
        const texture = new CanvasTexture(message.image);
        texture.colorSpace = SRGBColorSpace;
        texture.flipY = false;
        material.uniforms.headline.value = texture;
        material.uniforms.hasHeadline.value = 1;
      }
    },
    update(dt, time) {
      const tall = size.width / size.height < 0.9;
      intro = Math.min(1, intro + dt / 2.6);
      progress = reducedMotion ? 0 : ease(progress, scrolled, 7, dt);
      lean.x = ease(lean.x, reducedMotion ? 0 : pointer.x, 3, dt);
      lean.y = ease(lean.y, reducedMotion ? 0 : pointer.y, 3, dt);
      const { uniforms } = material;
      const grown = (0.7 + 0.3 * smooth(0, 1, intro)) * (1 + progress * 0.9);
      // A short phone leaves little room under the buttons: lower, and a little smaller.
      const short = tall ? Math.min(1, Math.max(0, (SHORT_PHONE - size.height) / 100)) : 0;
      const width = tall ? 0.92 - 0.14 * short : 0.62;
      uniforms.unit.value = ((width * uniforms.aspect.value) / 9) * grown * (tall ? 1.05 : 1);
      if (!tall) uniforms.unit.value = Math.min(uniforms.unit.value, 0.106 * grown);
      uniforms.centre.value.set(tall ? 0.05 : 0.43, (tall ? -0.56 - 0.13 * short : -0.17) + progress * 0.25);
      uniforms.view.value.set(0.2 + lean.y * 0.1 + Math.sin(time * 0.21) * 0.02 + progress * 0.35, -0.3 + lean.x * 0.09);
      flare = Math.max(0, flare - dt / 1.8);
      uniforms.flare.value = flare;
      uniforms.dive.value = smooth(0.02, 0.22, progress);
      uniforms.time.value = time + 20;
      uniforms.shown.value = smooth(0, 0.7, intro);
    },
    dispose() {
      forgetHeadline();
      material.dispose();
    },
  };
}
