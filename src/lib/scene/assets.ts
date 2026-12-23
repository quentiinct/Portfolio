import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RedFormat,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { ScenePalette } from "../palette";

/** What never changes with the palette: danger is red, safety is ice. */
export const SIGNALS = { ember: "#ff3b30", ice: "#9fd4ff" } as const;

const GRAIN_SIZE = 256;

/** Repeatable randomness, so every visitor sees the same scratches and sparks. */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Fine parallel scratches, the finish a lathe or a brush leaves on metal. */
function brushedGrain(): DataTexture {
  const random = createRandom(7);
  const data = new Uint8Array(GRAIN_SIZE * GRAIN_SIZE);
  for (let row = 0; row < GRAIN_SIZE; row++) {
    const base = 140 + random() * 100;
    for (let col = 0; col < GRAIN_SIZE; col++) data[row * GRAIN_SIZE + col] = base + random() * 14;
  }
  const texture = new DataTexture(data, GRAIN_SIZE, GRAIN_SIZE, RedFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** White in the middle, fading to nothing: a light without edges. */
function softFalloff(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [x, y] = [((i % size) / (size - 1)) * 2 - 1, (Math.floor(i / size) / (size - 1)) * 2 - 1];
    const light = Math.max(0, 1 - Math.hypot(x, y)) ** 1.6 * 255;
    data.set([light, light, light, 255], i * 4);
  }
  const texture = new DataTexture(data, size, size);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * A dark photo studio: thin strips of light, warm on the left and cold on the
 * right. On a black ground they are what draws the edges of glass and metal.
 */
function createStudio(renderer: WebGLRenderer): Texture {
  const studio = new Scene();
  studio.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: "#07080d", side: BackSide })));

  const falloff = softFalloff();
  type Place = [number, number, number];
  const panel = (color: string, power: number, size: [number, number], position: Place, soft = false) => {
    const mesh = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({
        color: new Color(color).multiplyScalar(power),
        side: DoubleSide,
        ...(soft && { map: falloff, transparent: true, blending: AdditiveBlending, depthWrite: false }),
      }),
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };

  panel("#ffe3b8", 11, [18, 1.7], [-2, 14, 5]);
  panel("#ffd9a0", 5, [2.2, 15], [-14, 2, 7]);
  panel("#a9d0ff", 9, [1.4, 18], [14, 1, 4]);
  panel("#6f8dff", 3.5, [10, 2.5], [6, -13, 3]);
  // Wide and soft, for the flat faces that look straight at the visitor.
  panel("#ffd9a0", 1.9, [26, 22], [5, -5, 15], true);
  panel("#ffe9cc", 1.5, [22, 18], [-9, 5, 14], true);
  panel("#dfe8ff", 1.6, [20, 16], [3, 13, 11], true);
  panel("#ff9a5a", 2.4, [5, 1], [3, 5, -15]);

  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.008);
  generator.dispose();
  studio.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  falloff.dispose();
  return texture;
}

export function createAssets(renderer: WebGLRenderer, palette: ScenePalette) {
  const grain = brushedGrain();
  let studio: Texture | null = null;
  const metal = (color: string, roughness: number, brushed = false) =>
    new MeshStandardMaterial({
      color,
      metalness: 1,
      roughness,
      ...(brushed && { bumpMap: grain, bumpScale: 0.7 }),
    });

  const materials = {
    brass: metal("#e89a32", 0.36, true),
    brassPolished: metal("#eda03a", 0.21),
    brassDark: new MeshStandardMaterial({ color: "#2a1905", metalness: 0.8, roughness: 0.6 }),
    steel: metal("#d3dce6", 0.17),
    gunmetal: metal("#59626f", 0.26),
  };

  /** Shared by every scene: repainting them repaints the whole site. */
  const tones = {
    accent: new Color(),
    disc: [new Color(), new Color(), new Color()] as const,
    flame: [new Color(), new Color()] as const,
  };
  function paint(next: ScenePalette) {
    tones.accent.set(next.accent);
    tones.disc.forEach((tone, i) => tone.set(next.disc[i]));
    tones.flame.forEach((tone, i) => tone.set(next.flame[i]));
    materials.brass.color.set(next.metal[0]);
    materials.brassPolished.color.set(next.metal[1]);
  }
  paint(palette);

  return {
    materials,
    tones,
    paint,
    /** Lit on first use: the opening scene does without it and appears sooner. */
    get studio() {
      studio ??= createStudio(renderer);
      return studio;
    },
    dispose() {
      Object.values(materials).forEach((material) => material.dispose());
      grain.dispose();
      studio?.dispose();
    },
  };
}

export type SharedAssets = ReturnType<typeof createAssets>;
export type SharedMaterials = SharedAssets["materials"];
