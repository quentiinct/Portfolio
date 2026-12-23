import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Curve,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  TubeGeometry,
  Vector3,
} from "three";
import { SIGNALS, createRandom } from "../assets";
import { layChain, type ChainNode } from "../chainPath";
import { createGuilloche } from "../guilloche";
import type { Point, StageMessage } from "../messages";
import { Spring } from "../spring";
import { createPixelCamera, ease, type Stage, type StageContext } from "../stage";

const WIRE = 0.085;
const HALF_WIDTH = 0.17;
const GRAVITY = 16;
const DRAG = 0.988;
/** A new chain falls from this height, in world units, and is held after this long. */
const DROP = 0.6;
const CATCH_SECONDS = 0.62;
const CATCH_DRAG = 0.065;
/** A repaired chain closes in this long, held loosely at first. */
const MEND_SECONDS = 0.5;
const MEND_GRIP = 0.3;
const ITERATIONS = 16;
const SPARKS = 150;
const POINTER_REACH = 0.9;
const LAST_LINK = 0.62;

/** A stadium: two straight sides joined by two half circles. `gap` leaves it open, as if sawn. */
class LinkCurve extends Curve<Vector3> {
  constructor(
    private readonly inner: number,
    private readonly gap: number,
  ) {
    super();
  }

  getPoint(t: number, target = new Vector3()): Vector3 {
    const r = HALF_WIDTH;
    const straight = this.inner - 2 * (r - WIRE);
    const arc = Math.PI * r;
    const total = 2 * straight + 2 * arc;
    let at = ((this.gap / 2 + t * (1 - this.gap) + 0.75 * (straight / total)) % 1) * total;
    if (at < straight) return target.set(at - straight / 2, r, 0);
    at -= straight;
    if (at < arc) return target.set(straight / 2 + Math.sin(at / r) * r, Math.cos(at / r) * r, 0);
    at -= arc;
    if (at < straight) return target.set(straight / 2 - at, -r, 0);
    at -= straight;
    return target.set(-straight / 2 - Math.sin(at / r) * r, -Math.cos(at / r) * r, 0);
  }
}

type LinkBody = ChainNode & {
  mesh: Mesh;
  home: Point;
  position: Vector3;
  previous: Vector3;
  roll: number;
};

const ICE = new Color(SIGNALS.ice);

/** A real chain hung across the attack. Saw one link and gravity does the rest. */
export function createChainStage({ assets, reducedMotion }: StageContext): Stage {
  const { materials } = assets;
  const scene = new Scene();
  scene.environment = assets.studio;
  const view = createPixelCamera(20);

  const chain = new Group();
  scene.add(chain);
  const stepMaterials: MeshStandardMaterial[] = [];
  let links: LinkBody[] = [];
  let cut: number | null = null;
  let vertical = false;
  let pointer: Point | null = null;
  /** How firmly the marks hold the chain: it drops in loose, then is caught. */
  let grip = 0;
  /** Goes from 1 to 0 as the swing of a freshly hung chain dies down. */
  let calm = 0;
  /** A joint being closed: `left` goes from 1 to 0. */
  let mending: { index: number; gap: number; left: number; seconds: number } | null = null;
  let entered = reducedMotion;
  /** What the page last asked for, to hang it again when the stage changes size. */
  let wanted: { marks: Point[]; end: Point } | null = null;

  // ── The target: a ruby that dies down once it is out of reach ─
  const target = new Group();
  const gemMaterial = new MeshPhysicalMaterial({
    color: "#5c0710",
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1,
    emissive: new Color(SIGNALS.ember),
    emissiveIntensity: 0.9,
    flatShading: true,
  });
  const gem = new Mesh(new IcosahedronGeometry(0.36, 0), gemMaterial);
  gem.scale.set(0.86, 1.18, 0.86);
  const halo = createGuilloche([{ radius: 0.66, depth: 0.11, petals: 12, swell: 3, curves: 10 }], new Color(SIGNALS.ember), 0.5);
  const gemLight = new PointLight(SIGNALS.ember, 14, 0, 1.8);
  gemLight.position.z = 1;
  target.add(gem, halo.lines, gemLight);
  scene.add(target);
  const danger = new Spring(1, 60, 11);

  // ── Sparks ──────────────────────────────────────────────────
  const random = createRandom(19);
  const sparkPositions = new Float32Array(SPARKS * 3).fill(999);
  const sparkSpeeds = Array.from({ length: SPARKS }, () => new Vector3());
  let sparkLife = 0;
  const sparkGeometry = new BufferGeometry().setAttribute("position", new BufferAttribute(sparkPositions, 3));
  const sparkMaterial = new PointsMaterial({
    color: new Color("#ffc36b").multiplyScalar(5),
    size: 0.045,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  scene.add(sparks);
  const flash = new PointLight("#ffd08a", 0, 0, 1.6);
  const lamp = new PointLight("#ffe6bd", 4.5, 0, 1.6);
  scene.add(flash, lamp);

  function burst({ x, y }: Point) {
    sparkLife = 1;
    sparkSpeeds.forEach((speed, i) => {
      sparkPositions.set([x, y, 0.1], i * 3);
      const angle = random() * Math.PI * 2;
      const power = 1.5 + random() * random() * 9;
      speed.set(Math.cos(angle) * power, Math.sin(angle) * power + 2.5, (random() - 0.3) * 4);
    });
    flash.position.set(x, y, 0.8);
  }

  function geometryFor(pitch: number, step: boolean, open: boolean) {
    return new TubeGeometry(new LinkCurve(pitch, open ? 0.16 : 0), 96, step ? WIRE * 1.25 : WIRE, 14, !open);
  }

  function clear() {
    links.forEach(({ mesh }) => mesh.geometry.dispose());
    stepMaterials.splice(0).forEach((material) => material.dispose());
    chain.clear();
  }

  /**
   * Where a link starts from before it is caught: above a horizontal chain, beside
   * a vertical one. Always across the chain: moved along it, links would fold over
   * each other and stay stuck that way.
   */
  function comingIn({ x, y }: Point): Vector3 {
    return vertical ? new Vector3(x - 1.3 - Math.sin(y * 0.6) * 0.4, y, 0) : new Vector3(x, y + DROP + Math.sin(x * 1.3) * 0.25, 0);
  }

  function lay(marks: Point[], end: Point, fresh: boolean) {
    clear();
    mending = null;
    wanted = { marks, end };
    if (fresh) grip = reducedMotion ? 1 : 0;
    const homes = marks.map(view.toWorld);
    const last = view.toWorld(end);
    vertical = homes.length > 1 && Math.abs(homes[1].y - homes[0].y) > Math.abs(homes[1].x - homes[0].x);
    // The first link is always out of sight, however wide the margin.
    const edge = view.toWorld({ x: -60, y: 0 }).x;
    const start = vertical ? { x: homes[0].x, y: homes[0].y + 2.6 } : { x: Math.min(homes[0].x - 3.96, edge), y: homes[0].y + 0.5 };
    target.position.set(last.x, last.y, 0);
    const stop = vertical ? { x: last.x, y: last.y + 0.5 } : { x: last.x - 0.8, y: last.y };

    links = layChain(start, homes, stop).map((node) => {
      const isStep = node.step !== null;
      const pitch = node.pitch || LAST_LINK;
      const material = isStep ? materials.brassPolished.clone() : materials.gunmetal;
      if (isStep) stepMaterials.push(material);
      const mesh = new Mesh(geometryFor(pitch, isStep, isStep && node.step === cut), material);
      chain.add(mesh);
      const position = grip < 1 ? comingIn(node) : new Vector3(node.x, node.y, 0);
      return {
        ...node,
        pitch,
        mesh,
        home: { x: node.x, y: node.y },
        position,
        previous: position.clone(),
        roll: 0,
      };
    });
    // Roll is counted from the marked links, which always face the visitor.
    const firstStep = links.findIndex((link) => link.step !== null);
    links.forEach((link, index) => {
      link.roll = (index - firstStep) % 2 === 0 ? 0 : Math.PI / 2;
    });
  }

  const cutIndex = () => (cut === null ? -1 : links.findIndex((link) => link.step === cut));

  /** Closes a cut: the two ends are drawn together instead of snapping. */
  function mendFrom(index: number) {
    if (vertical) {
      // The rest had fallen past the end of the page: it comes back in from the side.
      links.slice(index + 1).forEach((link, rank) => {
        link.position.set(link.home.x - Math.min(0.9, 0.2 + rank * 0.12), link.home.y, 0);
        link.previous.copy(link.position);
      });
    }
    const [end, next] = [links[index], links[index + 1]];
    if (!end || !next) return;
    mending = { index, gap: gapAfter(index), left: 1, seconds: MEND_SECONDS };
    grip = Math.min(grip, MEND_GRIP);
  }

  /** How far a link is from the next one, beyond their normal distance. */
  function gapAfter(index: number): number {
    const [end, next] = [links[index], links[index + 1]];
    return end && next ? Math.max(0, end.position.distanceTo(next.position) - end.pitch) : 0;
  }

  function saw(next: number | null) {
    const previousIndex = cutIndex();
    cut = next;
    const index = cutIndex();
    for (const changed of new Set([previousIndex, index])) {
      const link = links[changed];
      if (!link) continue;
      link.mesh.geometry.dispose();
      link.mesh.geometry = geometryFor(link.pitch, true, changed === index);
    }
    danger.target = cut === null ? 1 : 0;
    if (vertical && index >= 0 && index < previousIndex) {
      // Cut higher up: what had already fallen stays down, and the rest falls after it.
      mending = { index: previousIndex, gap: gapAfter(previousIndex), left: 1, seconds: Infinity };
    } else if (previousIndex >= 0) mendFrom(previousIndex);
    if (index >= 0) {
      // Where the link belongs: it may have just been moved aside to come back in.
      burst(links[index].home);
      links.slice(index + 1).forEach((link) => {
        link.previous.x += (random() - 0.5) * 0.03;
        link.previous.z += (random() - 0.5) * 0.06;
      });
    }
  }

  /** Reused: the solver runs thousands of times a second. */
  const speed = new Vector3();
  const between = new Vector3();

  function move(dt: number, time: number) {
    grip = Math.min(1, grip + dt / CATCH_SECONDS);
    // Caught, the chain sinks into the marks instead of bouncing off them.
    calm = grip < 1 ? 1 : ease(calm, 0, 1.6, dt);
    if (mending) mending = mending.left > 0 ? { ...mending, left: Math.max(0, mending.left - dt / mending.seconds) } : null;
    const drag = DRAG - CATCH_DRAG * calm * grip;
    const broken = cutIndex();
    const lastIndex = links.length - 1;
    links.forEach((link, index) => {
      const { position, previous } = link;
      speed.copy(position).sub(previous).multiplyScalar(drag);
      previous.copy(position);
      position.add(speed);
      position.y -= GRAVITY * dt * dt;
      position.z *= 0.995;

      const held = broken < 0 || index <= broken;
      if (held) {
        // Upstream of the cut, the chain is still taut: it breathes around its place.
        const sway = Math.sin(time * 1.3 + index * 0.5) * 0.018;
        const strength = (link.step !== null ? 0.22 : 0.05) * grip ** 3;
        position.x += (link.home.x - position.x) * strength;
        position.y += (link.home.y + sway - position.y) * strength;
      }
      if (pointer) {
        const away = { x: position.x - pointer.x, y: position.y - pointer.y };
        const distance = Math.hypot(away.x, away.y);
        if (distance < POINTER_REACH && distance > 0.01) {
          const push = ((POINTER_REACH - distance) / POINTER_REACH) ** 2 * 0.012;
          position.x += (away.x / distance) * push;
          position.y += (away.y / distance) * push;
          position.z -= push * 0.8;
        }
      }
    });

    const freeEnd = vertical && broken >= 0;
    for (let i = 0; i < ITERATIONS; i++) {
      links[0].position.set(links[0].home.x, links[0].home.y, 0);
      if (!freeEnd) links[lastIndex].position.set(links[lastIndex].home.x, links[lastIndex].home.y, 0);
      for (let index = 0; index < lastIndex; index++) {
        if (index === broken) continue;
        const [a, b] = [links[index].position, links[index + 1].position];
        between.copy(b).sub(a);
        const length = between.length() || 1e-6;
        const open = mending?.index === index ? mending.gap * mending.left ** 2 : 0;
        const slack = links[index].pitch * 1.004 + open;
        const correction = between.multiplyScalar((length - slack) / length / 2);
        a.add(correction);
        b.sub(correction);
      }
    }
  }

  const matrix = new Matrix4();
  const roll = new Quaternion();
  const [along, normal, side] = [new Vector3(), new Vector3(), new Vector3()];
  const AXIS_X = new Vector3(1, 0, 0);

  function pose(dt: number, time: number) {
    const broken = cutIndex();
    links.forEach((link, index) => {
      const before = index > 0 && index - 1 !== broken ? links[index - 1].position : link.position;
      const after = index < links.length - 1 && index !== broken ? links[index + 1].position : link.position;
      along.copy(after).sub(before);
      if (along.lengthSq() < 1e-6) along.set(1, 0, 0);
      along.normalize();
      normal.set(0, 0, 1).addScaledVector(along, -along.z).normalize();
      side.crossVectors(normal, along);
      matrix.makeBasis(along, side, normal);
      roll.setFromAxisAngle(AXIS_X, link.roll + Math.sin(time * 0.8 + index) * 0.07);
      link.mesh.quaternion.setFromRotationMatrix(matrix).multiply(roll);
      link.mesh.position.copy(link.position);

      if (link.step === null) return;
      const lost = broken >= 0 && index > broken;
      const fixed = index === broken;
      const material = link.mesh.material as MeshStandardMaterial;
      material.color.lerp(fixed ? ICE : lost ? DEAD : materials.brassPolished.color, 1 - Math.exp(-6 * dt));
      material.emissive.lerp(fixed ? ICE : BLACK, 1 - Math.exp(-6 * dt));
      material.emissiveIntensity = fixed ? 0.1 : 0;
    });

    gem.rotation.set(0.2, time * 0.5, 0);
    gem.position.y = Math.sin(time * 1.2) * 0.03;
    const alive = Math.max(0, danger.value);
    gemMaterial.emissive.copy(ICE).lerp(EMBER, alive);
    gemMaterial.emissiveIntensity = 0.05 + alive * (0.34 + 0.12 * Math.sin(time * 3));
    gemMaterial.color.set("#26323f").lerp(RUBY, alive);
    halo.uniforms.time.value = time * 2;
    halo.uniforms.tint.value.copy(ICE).lerp(EMBER, alive);
    halo.uniforms.pulse.value = Math.max(0, Math.sin(time * 3)) * alive * 0.5;
    gemLight.color.copy(ICE).lerp(EMBER, alive);
    gemLight.intensity = 3 + alive * 6;

    sparkLife = Math.max(0, sparkLife - dt * 0.75);
    flash.intensity = sparkLife ** 4 * 90;
    sparkMaterial.opacity = sparkLife;
    sparkSpeeds.forEach((speed, i) => {
      speed.y -= 13 * dt;
      speed.multiplyScalar(1 - 1.1 * dt);
      sparkPositions[i * 3] += speed.x * dt;
      sparkPositions[i * 3 + 1] += speed.y * dt;
      sparkPositions[i * 3 + 2] += speed.z * dt;
    });
    sparkGeometry.attributes.position.needsUpdate = true;

    lamp.position.set(
      ease(lamp.position.x, pointer?.x ?? 0, 5, dt),
      ease(lamp.position.y, pointer?.y ?? 1.5, 5, dt),
      2.2,
    );
  }

  return {
    scene,
    camera: view.camera,
    look: { exposure: 1.1, bloom: 1.25, threshold: 1.25 },
    resize(width, height) {
      view.resize(width, height);
      if (wanted) lay(wanted.marks, wanted.end, false);
    },
    receive(message: StageMessage) {
      if (message.type === "layout" && message.end) lay(message.points, message.end, message.fresh ?? false);
      if (message.type === "progress" && message.value === 1) entered = true;
      if (message.type === "cut") saw(message.link);
      if (message.type === "pointer") pointer = message.at && !reducedMotion ? view.toWorld(message.at) : null;
    },
    update(dt, time) {
      chain.visible = entered;
      if (links.length === 0 || !entered) return;
      danger.step(dt);
      move(dt, time);
      pose(dt, time);
    },
    dispose() {
      clear();
      halo.dispose();
      gemMaterial.dispose();
      sparkGeometry.dispose();
      sparkMaterial.dispose();
    },
  };
}

const EMBER = new Color(SIGNALS.ember);
const DEAD = new Color("#3d434d");
const BLACK = new Color("#000000");
const RUBY = new Color("#5c0710");
