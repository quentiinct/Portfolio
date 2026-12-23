const CELL = 128;
const HEIGHT = 142;
const LETTERS = 26;

/** A to Z side by side, in the face of `title`: the letters engraved on the cryptex. */
export async function drawAlphabet(title: HTMLElement): Promise<ImageBitmap | null> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = CELL * LETTERS;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.font = `400 126px ${getComputedStyle(title).fontFamily}`;
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  for (let i = 0; i < LETTERS; i++) context.fillText(String.fromCharCode(65 + i), CELL * (i + 0.5), 116);
  return createImageBitmap(canvas);
}
