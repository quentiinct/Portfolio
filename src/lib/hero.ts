import type { StageKind } from "./scene/messages";

/**
 * The 3D scene of the first screen. "cryptex" is kept in reserve: engraved brass
 * rings that spin until a word lines up. Changing this word is all it takes.
 */
export const HERO_SCENE = "blackhole" as Extract<StageKind, "blackhole" | "cryptex">;
