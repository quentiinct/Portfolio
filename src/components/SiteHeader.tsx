"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "@/content/types";
import styles from "./SiteHeader.module.css";

type Props = { nav: Content["nav"]; otherLocale: "fr" | "en" };

/** Which section crosses the middle of the window. */
function useCurrentSection(hrefs: readonly string[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  const key = hrefs.join(" ");

  useEffect(() => {
    const sections = key.split(" ").flatMap((href) => document.querySelector(href) ?? []);
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        const left = entries.filter((entry) => !entry.isIntersecting).map((entry) => `#${entry.target.id}`);
        // Back at the top no section takes over: the menu then underlines nothing.
        setCurrent((now) => (entered ? `#${entered.target.id}` : now && left.includes(now) ? null : now));
      },
      { rootMargin: "-49% 0px -49% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [key]);

  return current;
}

export function SiteHeader({ nav, otherLocale }: Props) {
  const current = useCurrentSection(nav.items.map((item) => item.href));
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const place = () => {
      const link = list.querySelector<HTMLElement>("[aria-current]");
      list.style.setProperty("--shown", link ? "1" : "0");
      if (!link) return;
      list.style.setProperty("--left", `${link.offsetLeft}px`);
      list.style.setProperty("--wide", String(link.offsetWidth));
    };
    place();
    const onResize = new ResizeObserver(place);
    onResize.observe(list);
    return () => onResize.disconnect();
  }, [current]);

  return (
    <header className={styles.header}>
      <a href="#top" className={styles.name}>
        Quentin Courtade
      </a>
      <nav aria-label={nav.label}>
        <ul ref={listRef} className={styles.items}>
          {nav.items.map((item) => (
            <li key={item.href} className={styles.item}>
              <a href={item.href} aria-current={current === item.href ? "location" : undefined}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a href={nav.otherLocale.href} hrefLang={otherLocale} className={styles.locale} aria-label={nav.otherLocale.label}>
        {nav.otherLocale.short}
      </a>
    </header>
  );
}
