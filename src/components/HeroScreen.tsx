"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { drawAlphabet } from "@/lib/alphabet";
import { drawHeadline } from "@/lib/headline";
import { HERO_SCENE } from "@/lib/hero";
import type { StageHandle } from "@/lib/scene/client";
import styles from "./HeroScreen.module.css";
import { StageView } from "./StageView";

/** The first screen: a 3D scene behind the text, which it can bend. */
export function HeroScreen({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<StageHandle | null>(null);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const view = viewRef.current;
    const title = root?.querySelector<HTMLElement>("h1");
    if (!stage || !root || !view || !title) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const follow = () => {
      const scrolled = -root.getBoundingClientRect().top / view.clientHeight;
      if (!still) stage.send({ type: "progress", value: Math.min(1, Math.max(0, scrolled)) });
    };
    // Letters are a detail of the scene: if they can't be drawn, it goes on without them.
    const dress = async () => {
      if (HERO_SCENE === "cryptex") {
        const image = await drawAlphabet(title);
        if (image) stage.send({ type: "glyphs", image });
        return;
      }
      const image = await drawHeadline(title, root, view);
      if (image) stage.send({ type: "headline", image });
    };
    const poke = (event: MouseEvent) => {
      if (!(event.target as Element).closest("a, button")) stage.send({ type: "poke" });
    };

    const onResize = new ResizeObserver(() => {
      follow();
      dress().catch(() => undefined);
    });
    onResize.observe(view);
    window.addEventListener("scroll", follow, { passive: true });
    root.addEventListener("click", poke);
    return () => {
      onResize.disconnect();
      window.removeEventListener("scroll", follow);
      root.removeEventListener("click", poke);
    };
  }, [stage]);

  // eslint-disable-next-line @next/next/no-img-element
  const picture = <img src="/hero.webp" alt="" width={1200} height={827} className={styles.still} />;

  return (
    <div ref={rootRef} className={styles.screen}>
      <div ref={viewRef} className={styles.view}>
        <span className={styles.dawn} aria-hidden="true" />
        <StageView
          kind={HERO_SCENE}
          className={styles.stage}
          onReady={setStage}
          onLost={() => {
            setStage(null);
            setLost(true);
          }}
        />
        {lost ? picture : <noscript>{picture}</noscript>}
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
