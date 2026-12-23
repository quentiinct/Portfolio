"use client";

import { useEffect, useRef, useState } from "react";
import type { StageKind } from "@/lib/scene/messages";
import type { StageHandle } from "@/lib/scene/client";
import { distanceToScreen, turns } from "@/lib/turns";
import styles from "./StageView.module.css";

type Props = {
  kind: StageKind;
  className?: string;
  /** Called once the scene can be drawn. */
  onReady?: (stage: StageHandle) => void;
  /** The scene stopped, or never started. */
  onLost?: () => void;
  /** Tells the scene when it really comes into view, so its entrance is seen. */
  announces?: boolean;
};

const ENTRANCE_RATIO = 0.35;

/** A window onto one of the 3D scenes. Purely visual: the page says everything in HTML. */
export function StageView({ kind, className = "", onReady, onLost, announces = false }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onLost });
  const [live, setLive] = useState(false);

  useEffect(() => {
    callbacks.current = { onReady, onLost };
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let stage: StageHandle | null = null;
    let release = () => {};

    const entrance = new IntersectionObserver(
      ([entry]) => {
        const seen = entry.intersectionRatio >= ENTRANCE_RATIO || entry.intersectionRect.height > innerHeight * 0.4;
        if (seen) stage?.send({ type: "progress", value: 1 });
      },
      { threshold: [0, 0.15, ENTRANCE_RATIO, 0.6] },
    );

    const lose = () => {
      setLive(false);
      callbacks.current.onLost?.();
    };

    /** Settles once the scene can be drawn, or never will be: the next one then gets its turn. */
    async function prepare(element: HTMLElement) {
      const { getEngine } = await import("@/lib/scene/client");
      const engine = await getEngine();
      if (cancelled) return;
      await new Promise<void>((resolve) => {
        release = resolve;
        const mounted = engine.mount(kind, element, {
          onReady: () => {
            setLive(true);
            callbacks.current.onReady?.(mounted);
            if (announces) entrance.observe(element);
            resolve();
          },
          onCrash: () => {
            lose();
            resolve();
          },
        });
        stage = mounted;
      });
    }

    const leave = turns.take({
      distance: () => distanceToScreen(host),
      prepare: () =>
        prepare(host).catch(() => {
          if (!cancelled) lose();
        }),
    });

    return () => {
      cancelled = true;
      leave();
      release();
      entrance.disconnect();
      stage?.unmount();
    };
  }, [kind, announces]);

  return <div ref={hostRef} className={`${styles.stage} ${className}`} data-live={live} aria-hidden="true" />;
}
