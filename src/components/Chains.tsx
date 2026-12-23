"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { WRITEUP_LINKS } from "@/content/links";
import type { Chain, ChainsCopy } from "@/content/types";
import { isTargetReached, linkStatuses, toggleFix } from "@/lib/chain";
import { format } from "@/lib/format";
import { centreWithin } from "@/lib/place";
import type { StageHandle } from "@/lib/scene/client";
import styles from "./Chains.module.css";
import { StageView } from "./StageView";

type Props = { chains: readonly Chain[]; copy: ChainsCopy };

export function Chains({ chains, copy }: Props) {
  const [selected, setSelected] = useState(0);
  const [fixedAt, setFixedAt] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<StageHandle | null>(null);

  const chain = chains[selected];
  const statuses = linkStatuses(chain.links.length, fixedAt);
  const reached = isTargetReached(fixedAt);

  /** Hangs the 3D chain on the marks the page leaves for it. */
  const hang = useCallback((fresh: boolean) => {
    const board = boardRef.current;
    const frame = board?.querySelector("canvas")?.parentElement;
    const end = board?.querySelector<HTMLElement>("[data-end]");
    if (!board || !frame || !end) return;
    const points = [...board.querySelectorAll<HTMLElement>("[data-mark]")].map((mark) => centreWithin(mark, frame));
    stageRef.current?.send({ type: "layout", points, end: centreWithin(end, frame), fresh });
  }, []);

  useEffect(() => {
    const board = boardRef.current;
    if (!live || !board) return;
    // The observer calls once at the start: that is the new chain, the rest are resizes.
    let fresh = true;
    const observer = new ResizeObserver(() => {
      hang(fresh);
      fresh = false;
    });
    observer.observe(board);
    return () => observer.disconnect();
  }, [live, hang, selected]);

  function fix(next: number | null) {
    setFixedAt(next);
    stageRef.current?.send({ type: "cut", link: next });
  }

  function select(index: number) {
    if (index === selected) return;
    setSelected(index);
    fix(null);
  }

  function moveWithArrows(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (selected + step + chains.length) % chains.length;
    select(next);
    tabsRef.current[next]?.focus();
  }

  return (
    <div className={styles.explorer}>
      <div role="tablist" aria-label={copy.tabsLabel} className={styles.tabs} onKeyDown={moveWithArrows}>
        {chains.map(({ id, name, source }, index) => (
          <button
            key={id}
            ref={(node) => {
              tabsRef.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-controls="chain-panel"
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            className={styles.tab}
            onClick={() => select(index)}
          >
            <span className={styles.tabName}>{name}</span>
            <span className={styles.tabSource}>{source}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="chain-panel" aria-labelledby={`tab-${chain.id}`}>
        <div className={styles.summary}>
          <p>{chain.summary}</p>
          <a href={WRITEUP_LINKS[chain.id]} className="textLink">
            {copy.readWriteup}
          </a>
        </div>

        <div ref={boardRef} className={styles.board} data-live={live}>
          <StageView
            kind="chain"
            announces
            className={styles.stage}
            onReady={(stage) => {
              stageRef.current = stage;
              setLive(true);
              stage.send({ type: "cut", link: fixedAt });
            }}
            onLost={() => {
              stageRef.current = null;
              setLive(false);
            }}
          />
          <ol className={styles.links} data-count={chain.links.length} key={chain.id}>
            {chain.links.map((link, index) => {
              const action = statuses[index] === "fixed" ? copy.removeFix : copy.applyFix;
              return (
                <li key={link.title} className={styles.link} data-status={statuses[index]}>
                  <span className={styles.mark} data-mark aria-hidden="true" />
                  <h3 className={styles.title}>{link.title}</h3>
                  <p className={styles.weakness}>{link.weakness}</p>
                  <code className={styles.code}>{link.code}</code>
                  <p className={styles.fix}>
                    <strong>{copy.fixLabel}</strong> {link.fix}
                  </p>
                  <button
                    type="button"
                    className={styles.toggle}
                    data-lit
                    aria-label={`${action}, ${link.title}`}
                    onClick={() => fix(toggleFix(fixedAt, index))}
                  >
                    {action}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className={styles.target} data-reached={reached}>
            <span className={styles.gem} data-end aria-hidden="true" />
            <span className={styles.targetName}>{chain.target}</span>
            <span key={String(reached)} className={styles.targetState}>{reached ? copy.reached : copy.safe}</span>
          </div>
        </div>

        <p className="srOnly" role="status">
          {fixedAt === null
            ? format(copy.announceReached, { target: chain.target })
            : format(copy.announceFixed, { link: fixedAt + 1, target: chain.target })}
        </p>
      </div>
    </div>
  );
}
