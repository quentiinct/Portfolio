"use client";

import { useEffect } from "react";

const LIT = ".button, [data-lit]";

/** Buttons catch a light that follows the pointer, windows lean towards it: one listener for the whole page. */
export function Glow() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let leaning: HTMLElement | null = null;
    const lean = (element: HTMLElement | null, x: number, y: number) => {
      if (leaning && leaning !== element) {
        leaning.style.setProperty("--lean-x", "0");
        leaning.style.setProperty("--lean-y", "0");
      }
      leaning = element;
      element?.style.setProperty("--lean-x", x.toFixed(3));
      element?.style.setProperty("--lean-y", y.toFixed(3));
    };
    const follow = (event: PointerEvent) => {
      const target = event.target as Element;
      const pane = target.closest?.<HTMLElement>("[data-lean]") ?? null;
      const area = pane?.getBoundingClientRect();
      lean(
        pane,
        area ? ((event.clientX - area.left) / area.width) * 2 - 1 : 0,
        area ? ((event.clientY - area.top) / area.height) * 2 - 1 : 0,
      );

      const element = target.closest?.<HTMLElement>(LIT);
      if (!element) return;
      const box = element.getBoundingClientRect();
      element.style.setProperty("--mx", `${event.clientX - box.left}px`);
      element.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, []);
  return null;
}
