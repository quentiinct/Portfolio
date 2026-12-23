/**
 * Draws an element's text on a transparent image the size of `view`, placed as
 * it is from the top left corner of `origin`. The crystal padlock bends this copy.
 */
export async function drawHeadline(
  element: HTMLElement,
  origin: HTMLElement,
  view: HTMLElement,
): Promise<ImageBitmap | null> {
  await document.fonts.ready;
  const scale = Math.min(window.devicePixelRatio, 1.5);
  const box = origin.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(view.clientWidth * scale);
  canvas.height = Math.round(view.clientHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.scale(scale, scale);
  context.fillStyle = "#ffffff";
  context.textBaseline = "alphabetic";
  for (const line of element.querySelectorAll<HTMLElement>("[data-line]")) {
    const style = getComputedStyle(line);
    const place = line.getBoundingClientRect();
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ("letterSpacing" in context) context.letterSpacing = style.letterSpacing;
    const text = line.dataset.line ?? "";
    const metrics = context.measureText(text);
    const height = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
    const baseline = place.top - box.top + (place.height - height) / 2 + metrics.fontBoundingBoxAscent;
    context.save();
    // Spacing may be rounded differently: the copy still ends where the original ends.
    context.translate(place.left - box.left, baseline);
    context.scale(place.width / metrics.width, 1);
    context.fillText(text, 0, 0);
    context.restore();
  }
  return createImageBitmap(canvas);
}
