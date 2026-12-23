"use client";

import { useEffect } from "react";

/** Gives the wheel some inertia, so everything tied to the scroll glides with it. Touch keeps its own. */
export function SmoothScroll() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)");
    if (calm.matches) return;
    let stop = () => {};
    let cancelled = false;
    import("lenis")
      .then(({ default: Lenis }) => {
        if (cancelled) return;
        const lenis = new Lenis({ autoRaf: true, lerp: 0.115, anchors: true });
        stop = () => lenis.destroy();
      })
      // The page scrolls perfectly well without it.
      .catch(() => undefined);
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  return null;
}
