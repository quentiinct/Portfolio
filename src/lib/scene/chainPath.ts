import type { Point } from "./messages";

/** Aimed length of one link, in world units. The real one adapts so links land on their marks. */
const PITCH = 0.66;

export type ChainNode = Point & {
  /** Rank of the attack step this link stands for, or null for an ordinary link. */
  step: number | null;
  /** Distance to the next link. */
  pitch: number;
};

/**
 * Links from `start` to `end`, passing exactly through every mark. There is
 * always an even number of links between two marks, so that all the marked
 * ones face the visitor: in a chain, every other link is seen edge-on.
 */
export function layChain(start: Point, marks: readonly Point[], end: Point): ChainNode[] {
  const stops = [start, ...marks, end];
  const nodes = stops.slice(0, -1).flatMap((from, index) => {
    const to = stops[index + 1];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.max(2, 2 * Math.round(length / PITCH / 2));
    return Array.from({ length: count }, (_, i) => ({
      x: from.x + ((to.x - from.x) * i) / count,
      y: from.y + ((to.y - from.y) * i) / count,
      step: i === 0 && index > 0 ? index - 1 : null,
      pitch: length / count,
    }));
  });
  return [...nodes, { ...end, step: null, pitch: 0 }];
}
