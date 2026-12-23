/**
 * Preparing a 3D scene keeps the graphics card busy for a moment, enough to be
 * felt in a scroll. So scenes take turns: one at a time, the nearest to the
 * screen first, the others while the visitor is reading the top of the page.
 */
export type Turn = {
  /** How far the scene is from the screen, in pixels: 0 when it shows. */
  distance: () => number;
  prepare: () => Promise<void>;
};

/** Between two scenes nobody is waiting for. */
const REST_MS = 500;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createTurns(rest: (ms: number) => Promise<void> = wait) {
  let waiting: readonly Turn[] = [];
  let busy = false;

  const nearest = () => waiting.reduce((best, turn) => (turn.distance() < best.distance() ? turn : best));

  async function work() {
    if (busy) return;
    busy = true;
    // Everything asking in the same breath is compared before the first one goes.
    await Promise.resolve();
    while (waiting.length > 0) {
      const turn = nearest();
      waiting = waiting.filter((other) => other !== turn);
      // A scene that fails tells its own section: the next ones still get their turn.
      await turn.prepare().catch(() => undefined);
      if (waiting.length > 0 && nearest().distance() > 0) await rest(REST_MS);
    }
    busy = false;
  }

  return {
    /** Queues a scene. Returns what takes it out of the queue. */
    take(turn: Turn): () => void {
      waiting = [...waiting, turn];
      void work();
      return () => {
        waiting = waiting.filter((other) => other !== turn);
      };
    },
  };
}

export const turns = createTurns();

/** Distance from an element to the screen, above or below. */
export function distanceToScreen(element: HTMLElement): number {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.max(0, top - window.innerHeight, -bottom);
}
