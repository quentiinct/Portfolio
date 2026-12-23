"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Credential } from "@/content/types";
import { centreWithin } from "@/lib/place";
import type { StageHandle } from "@/lib/scene/client";
import { KeyDrawing } from "./KeyDrawing";
import styles from "./Keyring.module.css";
import { StageView } from "./StageView";

/** The credentials, each with its key. The page leaves the places, the 3D scene puts the keys there. */
export function Keyring({ credentials }: { credentials: readonly Credential[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const stageRef = useRef<StageHandle | null>(null);
  const [live, setLive] = useState(false);

  const arrange = useCallback(() => {
    const list = listRef.current;
    const frame = list?.parentElement?.querySelector("canvas")?.parentElement;
    if (!list || !frame) return;
    const points = [...list.querySelectorAll<HTMLElement>("[data-key]")].map((place) => centreWithin(place, frame));
    stageRef.current?.send({ type: "layout", points });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!live || !list) return;
    const observer = new ResizeObserver(arrange);
    observer.observe(list);
    return () => observer.disconnect();
  }, [live, arrange]);

  const highlight = (index: number | null) => stageRef.current?.send({ type: "highlight", index });

  return (
    <div className={styles.keyring} data-live={live}>
      <StageView
        kind="keys"
        announces
        className={styles.stage}
        onReady={(stage) => {
          stageRef.current = stage;
          setLive(true);
          arrange();
        }}
        onLost={() => {
          stageRef.current = null;
          setLive(false);
        }}
      />
      <ul ref={listRef} className={styles.list}>
        {credentials.map((credential, index) => (
          <li
            key={credential.title}
            className={styles.credential}
            onPointerEnter={() => highlight(index)}
            onPointerLeave={() => highlight(null)}
          >
            <span data-key className={styles.key}>
              {!live && <KeyDrawing earned={credential.earned} />}
            </span>
            <div className="rise">
              <h3 className={styles.title}>{credential.title}</h3>
              <p className={styles.issuer}>{credential.issuer}</p>
            </div>
            <div className="rise">
              <p className={styles.status} data-earned={credential.earned}>
                {credential.status}
              </p>
              <p className={styles.detail}>{credential.detail}</p>
              {credential.link && (
                <a href={credential.link.href} className="textLink">
                  {credential.link.label}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
