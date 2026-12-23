import { Mesh, WebGLRenderer, type Object3D } from "three";
import { createAssets, type SharedAssets } from "./assets";
import type { EngineReply, EngineRequest, StageCanvas, StageKind, StageMessage } from "./messages";
import { createPipeline } from "./pipeline";
import type { Stage, StageContext } from "./stage";

type StageFactory = (context: StageContext) => Stage;

type Slot = {
  canvas: StageCanvas;
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  /** Null while the scene's code is loading: messages wait in `waiting`. */
  stage: Stage | null;
  waiting: StageMessage[];
  width: number;
  height: number;
  ratio: number;
  visible: boolean;
  ready: boolean;
  /** With reduced motion only: the picture is out of date. */
  stale: boolean;
};

type RunningSlot = Slot & { stage: Stage };

const isRunning = (slot: Slot): slot is RunningSlot => slot.stage !== null && slot.ready;

const FACTORIES: Record<StageKind, () => Promise<StageFactory>> = {
  chain: async () => (await import("./stages/chainStage")).createChainStage,
  keys: async () => (await import("./stages/keysStage")).createKeysStage,
  feather: async () => (await import("./stages/voxelStage")).createFeatherStage,
  scissors: async () => (await import("./stages/voxelStage")).createScissorsStage,
  blackhole: async () => (await import("./stages/blackHoleStage")).createBlackHoleStage,
  cryptex: async () => (await import("./stages/cryptexStage")).createCryptexStage,
  keyhole: async () => (await import("./stages/keyholeStage")).createKeyholeStage,
};

/** Leaves the page the time to lay the scene out before its rehearsal. */
const REHEARSAL_DELAY_MS = 120;
const MAX_FRAME = 0.05;
const STEP = 1 / 120;
/** How long a stage is played, unseen, to reach its resting state when motion is reduced. */
const SETTLE_SECONDS = 4;
const SLOW_FRAME = 1 / 42;
const MIN_QUALITY = 0.5;

/**
 * One WebGL context draws every 3D scene of the page, each copied to its own
 * canvas. The canvases scroll with the page, so nothing ever lags behind it.
 */
export function createEngine(reply: (message: EngineReply) => void) {
  const slots = new Map<string, Slot>();
  let renderer: WebGLRenderer | null = null;
  let pipeline: ReturnType<typeof createPipeline> | null = null;
  let assets: SharedAssets | null = null;
  let reducedMotion = false;
  let frame = 0;
  let previous = 0;
  let time = 0;
  let quality = 1;
  let averageFrame = 1 / 60;
  /** Average frame before quality was last lowered, to check that it helped. */
  let frameBefore: number | null = null;
  let adapting = true;
  let dead = false;

  function start(request: Extract<EngineRequest, { type: "init" }>) {
    reducedMotion = request.reducedMotion;
    const surface: StageCanvas =
      typeof OffscreenCanvas === "undefined" ? document.createElement("canvas") : new OffscreenCanvas(1, 1);
    surface.addEventListener("webglcontextlost", () => reply({ type: "failed", reason: "WebGL context lost" }));
    renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    pipeline = createPipeline(renderer);
    reply({ type: "capable" });
    assets = createAssets(renderer, request.palette);
  }

  async function mount(request: Extract<EngineRequest, { type: "mount" }>) {
    const { id, kind, canvas, width, height, ratio } = request;
    const context = canvas.getContext("2d") as Slot["context"] | null;
    if (!renderer || !pipeline || !assets || !context) throw new Error("The engine is not running");

    // Taken at once: the page may resize, hide or remove the stage while its code loads.
    const slot: Slot = {
      canvas,
      context,
      stage: null,
      waiting: [],
      width,
      height,
      ratio,
      visible: true,
      ready: false,
      stale: true,
    };
    slots.set(id, slot);
    const gone = () => dead || slots.get(id) !== slot;

    const create = await FACTORIES[kind]();
    if (gone()) return;
    const stage = create({
      assets,
      reducedMotion,
    });
    slot.stage = stage;
    stage.resize(slot.width, slot.height);
    slot.waiting.splice(0).forEach((message) => stage.receive(message));

    renderer.setRenderTarget(pipeline.drawing);
    // Without this extension three.js would warn, then compile the same way.
    const compiled = renderer.extensions.has("KHR_parallel_shader_compile")
      ? renderer.compileAsync(stage.scene, stage.camera)
      : renderer.compile(stage.scene, stage.camera);
    renderer.setRenderTarget(null);
    await compiled;
    if (gone()) return;
    slot.ready = true;
    reply({ type: "ready", id });
    wake();
    setTimeout(() => {
      if (!gone()) rehearse(slot);
    }, REHEARSAL_DELAY_MS);
  }

  /**
   * The first picture of a scene is the slow one: textures and buffers go to the
   * graphics card. Drawn while the scene is still off screen, nobody sees it stall.
   */
  function rehearse(slot: Slot) {
    if (reducedMotion || slot.visible || !isRunning(slot)) return;
    try {
      slot.stage.update(STEP, time);
      // What waits for its entrance is drawn too, or it would stall when it comes in.
      const hidden: Object3D[] = [];
      slot.stage.scene.traverse((object) => {
        if (!object.visible) hidden.push(object);
      });
      hidden.forEach((object) => {
        object.visible = true;
      });
      paint(slot);
      hidden.forEach((object) => {
        object.visible = false;
      });
      slot.context.clearRect(0, 0, slot.canvas.width, slot.canvas.height);
    } catch (error) {
      reply({ type: "failed", reason: String(error) });
    }
  }

  function paint(slot: RunningSlot) {
    if (!renderer || !pipeline) return;
    const scale = slot.ratio * quality;
    const width = Math.max(1, Math.round(slot.width * scale));
    const height = Math.max(1, Math.round(slot.height * scale));
    if (slot.canvas.width !== width || slot.canvas.height !== height) {
      slot.canvas.width = width;
      slot.canvas.height = height;
    }
    pipeline.render(slot.stage.scene, slot.stage.camera, width, height, slot.stage.look);
    slot.context.globalCompositeOperation = "copy";
    slot.context.drawImage(renderer.domElement, 0, pipeline.canvasHeight() - height, width, height, 0, 0, width, height);
  }

  /** With reduced motion a scene goes straight to its resting state, in a single picture. */
  function refresh(slot: RunningSlot) {
    if (!slot.stale) return;
    for (let elapsed = 0; elapsed < SETTLE_SECONDS; elapsed += STEP) slot.stage.update(STEP, 0);
    paint(slot);
    slot.stale = false;
  }

  /** A slow machine gets fewer pixels rather than fewer frames. */
  function adapt(elapsed: number) {
    averageFrame += (elapsed - averageFrame) * 0.03;
    if (!adapting || averageFrame < SLOW_FRAME) return;
    if (frameBefore !== null && averageFrame > frameBefore * 0.88) {
      // Fewer pixels changed nothing: the screen or a battery saver sets the pace.
      quality = 1;
      adapting = false;
      return;
    }
    if (quality <= MIN_QUALITY) return;
    frameBefore = averageFrame;
    quality = Math.max(MIN_QUALITY, quality * 0.75);
    averageFrame = 1 / 60;
  }

  function drawFrame(now: number) {
    const active = [...slots.values()].filter(isRunning).filter((slot) => slot.visible);
    if (reducedMotion) {
      active.forEach(refresh);
      return false;
    }
    const elapsed = Math.min(MAX_FRAME, (now - previous) / 1000);
    previous = now;
    time += elapsed;
    adapt(elapsed);
    for (const slot of active) {
      for (let left = elapsed; left > 1e-5; left -= STEP) slot.stage.update(Math.min(left, STEP), time);
      paint(slot);
    }
    return active.length > 0;
  }

  function tick(now: number) {
    frame = 0;
    if (dead) return;
    try {
      if (drawFrame(now)) frame = requestAnimationFrame(tick);
    } catch (error) {
      reply({ type: "failed", reason: String(error) });
    }
  }

  function wake() {
    if (frame || dead) return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function unmount(id: string) {
    const stage = slots.get(id)?.stage;
    slots.delete(id);
    if (!stage) return;
    stage.scene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    stage.dispose();
  }

  function handle(request: EngineRequest) {
    if (request.type === "init") return start(request);
    if (request.type === "paint") {
      assets?.paint(request.palette);
      slots.forEach((slot) => {
        slot.stale = true;
      });
      return wake();
    }
    if (request.type === "mount") {
      mount(request).catch((error: unknown) => {
        if (!dead) reply({ type: "failed", reason: String(error) });
      });
      return;
    }
    if (request.type === "unmount") return unmount(request.id);

    const slot = slots.get(request.id);
    if (!slot) return;
    if (request.type === "resize") {
      Object.assign(slot, { width: request.width, height: request.height, ratio: request.ratio });
      slot.stage?.resize(request.width, request.height);
      slot.stale = true;
    }
    if (request.type === "visible") slot.visible = request.visible;
    if (request.type === "stage") {
      const { message } = request;
      if (slot.stage) slot.stage.receive(message);
      else slot.waiting.push(message);
      slot.stale = true;
    }
    wake();
  }

  return {
    handle(request: EngineRequest) {
      if (dead) return;
      try {
        handle(request);
      } catch (error) {
        reply({ type: "failed", reason: String(error) });
      }
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      [...slots.keys()].forEach(unmount);
      pipeline?.dispose();
      assets?.dispose();
      renderer?.dispose();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
