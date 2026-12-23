import { PALETTE, type ScenePalette } from "../palette";
import type { EngineReply, EngineRequest, StageKind, StageMessage } from "./messages";

const MAX_PIXEL_RATIO = 1.75;

type Callbacks = { onReady: () => void; onCrash: () => void };

export type StageHandle = { send(message: StageMessage): void; unmount(): void };

type Transport = { post(request: EngineRequest, transfer?: Transferable[]): void; transfers: boolean };

/** `dead` outlives the scenes that were running: the next ones must know too. */
type Stages = { mounted: Map<string, Callbacks>; dead: boolean };

type Client = {
  paint(palette: ScenePalette): void;
  mount(kind: StageKind, host: HTMLElement, callbacks: Callbacks): StageHandle;
};

let running: Promise<Client> | null = null;

/** The engine is shared by the whole page and starts with the first scene. */
export function getEngine(): Promise<Client> {
  running ??= start();
  return running;
}

async function start(): Promise<Client> {
  const stages: Stages = { mounted: new Map(), dead: false };
  const crash = (reason: string) => {
    console.warn("The 3D scenes stopped, the page goes on without them.", reason);
    stages.dead = true;
    stages.mounted.forEach((callbacks) => callbacks.onCrash());
    stages.mounted.clear();
  };
  const receive = (reply: EngineReply) => {
    if (reply.type === "failed") crash(reply.reason);
    if (reply.type === "ready") stages.mounted.get(reply.id)?.onReady();
  };
  // Compiling shaders takes up to a second: a worker keeps the page responsive.
  // Some browsers have no WebGL in workers, so the page is the second choice.
  const transport = await inWorker(receive).catch(() => onPage(receive));
  return createClient(transport, stages);
}

function createClient(transport: Transport, stages: Stages): Client {
  let nextId = 0;
  const still = reducedMotion();
  return {
    paint: (palette) => transport.post({ type: "paint", palette }),
    mount(kind, host, callbacks) {
      if (stages.dead) {
        queueMicrotask(callbacks.onCrash);
        return { send: () => undefined, unmount: () => undefined };
      }
      const id = `${kind}-${nextId++}`;
      const canvas = document.createElement("canvas");
      host.replaceChildren(canvas);
      const size = () => ({
        width: Math.max(1, host.clientWidth),
        height: Math.max(1, host.clientHeight),
        ratio: Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
      });
      const send = (message: StageMessage) =>
        transport.post({ type: "stage", id, message }, message.type === "headline" || message.type === "glyphs" ? [message.image] : []);

      stages.mounted.set(id, callbacks);
      const surface = transport.transfers ? canvas.transferControlToOffscreen() : canvas;
      transport.post(
        { type: "mount", id, kind, canvas: surface, ...size() },
        surface instanceof HTMLCanvasElement ? [] : [surface],
      );

      let visible = true;
      const onScreen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        transport.post({ type: "visible", id, visible });
      });
      const onResize = new ResizeObserver(() => transport.post({ type: "resize", id, ...size() }));
      onScreen.observe(host);
      onResize.observe(host);

      const follow = (event: PointerEvent) => {
        if (!visible || event.pointerType !== "mouse") return;
        const box = host.getBoundingClientRect();
        send({ type: "pointer", at: { x: event.clientX - box.left, y: event.clientY - box.top } });
      };
      if (!still) window.addEventListener("pointermove", follow, { passive: true });

      return {
        send,
        unmount() {
          onScreen.disconnect();
          onResize.disconnect();
          window.removeEventListener("pointermove", follow);
          stages.mounted.delete(id);
          transport.post({ type: "unmount", id });
          canvas.remove();
        },
      };
    },
  };
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function inWorker(receive: (reply: EngineReply) => void): Promise<Transport> {
  if (!("Worker" in window) || !("transferControlToOffscreen" in HTMLCanvasElement.prototype)) {
    return Promise.reject(new Error("No drawing from a worker in this browser"));
  }
  const worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
  return new Promise((resolve, reject) => {
    let capable = false;
    const fail = (reason: string) => {
      worker.terminate();
      if (capable) receive({ type: "failed", reason });
      else reject(new Error(reason));
    };
    worker.onerror = (event) => fail(event.message || "The worker could not be loaded");
    worker.onmessage = ({ data }: MessageEvent<EngineReply>) => {
      if (data.type === "failed") return fail(data.reason);
      if (data.type !== "capable") return receive(data);
      capable = true;
      resolve({ post: (request, transfer = []) => worker.postMessage(request, transfer), transfers: true });
    };
    worker.postMessage({ type: "init", reducedMotion: reducedMotion(), palette: PALETTE } satisfies EngineRequest);
  });
}

async function onPage(receive: (reply: EngineReply) => void): Promise<Transport> {
  const { createEngine } = await import("./engine");
  return new Promise((resolve, reject) => {
    let capable = false;
    const engine = createEngine((reply) => {
      if (reply.type === "capable") {
        capable = true;
        resolve({ post: (request) => engine.handle(request), transfers: false });
        return;
      }
      if (reply.type === "failed") {
        engine.dispose();
        if (!capable) {
          reject(new Error(reply.reason));
          return;
        }
      }
      receive(reply);
    });
    engine.handle({ type: "init", reducedMotion: reducedMotion(), palette: PALETTE });
  });
}
