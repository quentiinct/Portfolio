/** The accent colours of the 3D scenes. Their CSS twins are at the top of globals.css. */
export type ScenePalette = {
  /** Engraved lines, ink, highlights. */
  accent: string;
  /** Metal of the keys, the chain and the keyhole: brushed, then polished. */
  metal: readonly [string, string];
  /** Gas around the black hole, from the cold rim to the white-hot edge. */
  disc: readonly [string, string, string];
  /** Light pouring through the keyhole: far away, then near. */
  flame: readonly [string, string];
};

/** Dusk: from violet to red, with a white-hot heart. */
export const PALETTE: ScenePalette = {
  accent: "#ff6ba8",
  metal: ["#d684bd", "#efa3d0"],
  disc: ["#6a1fd0", "#ff3f7a", "#ffd9b8"],
  flame: ["#c02ae0", "#ff9a8a"],
};
