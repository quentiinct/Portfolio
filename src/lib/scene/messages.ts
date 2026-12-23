import type { ScenePalette } from "../palette";

export type Point = { x: number; y: number };

export type StageKind = "chain" | "keys" | "feather" | "scissors" | "keyhole" | "blackhole" | "cryptex";

/** Sent to one stage. Positions are in CSS pixels from its top left corner. */
export type StageMessage =
  | { type: "pointer"; at: Point | null }
  | { type: "progress"; value: number }
  /** Black hole: the headline as an image, so the scene can bend it. */
  | { type: "headline"; image: ImageBitmap }
  /** Cryptex: the alphabet in the title face, A to Z side by side. */
  | { type: "glyphs"; image: ImageBitmap }
  /** Black hole and cryptex: a click on the scene. Keyhole: the address was copied. */
  | { type: "poke" }
  /** Chain and keys: where the page wants its links, its target, its keys. `fresh` drops a new chain in. */
  | { type: "layout"; points: Point[]; end?: Point; fresh?: boolean }
  | { type: "cut"; link: number | null }
  | { type: "highlight"; index: number | null };

export type StageCanvas = OffscreenCanvas | HTMLCanvasElement;

export type EngineRequest =
  | { type: "init"; reducedMotion: boolean; palette: ScenePalette }
  | { type: "paint"; palette: ScenePalette }
  | { type: "mount"; id: string; kind: StageKind; canvas: StageCanvas; width: number; height: number; ratio: number }
  | { type: "resize"; id: string; width: number; height: number; ratio: number }
  | { type: "visible"; id: string; visible: boolean }
  | { type: "stage"; id: string; message: StageMessage }
  | { type: "unmount"; id: string };

export type EngineReply =
  | { type: "capable" }
  | { type: "failed"; reason: string }
  | { type: "ready"; id: string };
