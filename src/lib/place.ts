import type { Point } from "./scene/messages";

/**
 * Centre of an element, from the top left corner of another one that shares an
 * offset parent chain. Reads the layout itself: running animations don't count.
 */
export function centreWithin(element: HTMLElement, frame: HTMLElement): Point {
  const corner = (start: HTMLElement) => {
    let [x, y] = [0, 0];
    for (let at: Element | null = start; at instanceof HTMLElement; at = at.offsetParent) {
      x += at.offsetLeft;
      y += at.offsetTop;
    }
    return { x, y };
  };
  const [own, origin] = [corner(element), corner(frame)];
  return { x: own.x - origin.x + element.offsetWidth / 2, y: own.y - origin.y + element.offsetHeight / 2 };
}
