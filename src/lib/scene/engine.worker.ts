import { createEngine } from "./engine";
import type { EngineReply, EngineRequest } from "./messages";

/** The page's TypeScript libraries describe a window, not a worker. */
type WorkerScope = {
  postMessage(reply: EngineReply): void;
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
};
const scope = self as unknown as WorkerScope;

const engine = createEngine((reply) => scope.postMessage(reply));
scope.onmessage = ({ data }) => engine.handle(data);
