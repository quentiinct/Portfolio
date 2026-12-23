import type { CSSProperties } from "react";
import type { Content } from "@/content/types";
import styles from "./Hero.module.css";

/** Letters are struck one after the other; the line itself is what gets read and measured. */
function Line({ text, from }: { text: string; from: number }) {
  return (
    <span className={styles.line} data-line={text}>
      {[...text].map((letter, index) => (
        <span key={index} className={styles.letter} style={{ "--i": from + index } as CSSProperties}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </span>
  );
}

export function Hero({ content }: { content: Content }) {
  const { hero } = content;
  const starts = hero.headline.map((_, index) => hero.headline.slice(0, index).join("").length);
  return (
    <section id="top" className={styles.hero}>
      <h1 className={styles.headline}>
        <span className="srOnly">
          {hero.headline.join(" ")}, {hero.role}
        </span>
        <span aria-hidden="true">
          {hero.headline.map((line, index) => (
            <Line key={line} text={line} from={starts[index]} />
          ))}
        </span>
      </h1>
      <div className={styles.text}>
        <p className={styles.role} aria-hidden="true">
          {hero.role}
        </p>
        <p className={styles.lead}>{hero.lead}</p>
        <div className={styles.actions}>
          <a href="#contact" className="button">
            {hero.contact}
          </a>
          <a href="#writeups" className="textLink">
            {hero.writeups}
          </a>
        </div>
      </div>
      <span className={styles.cue} aria-hidden="true" />
    </section>
  );
}
