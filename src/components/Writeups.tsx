import { LINKS } from "@/content/links";
import type { Content } from "@/content/types";
import { Chains } from "./Chains";
import styles from "./Writeups.module.css";

export function Writeups({ content }: { content: Content }) {
  const { writeups } = content;
  return (
    <section id="writeups" className={`section ${styles.writeups}`}>
      <div className="wrap">
        <h2 className={`unveil ${styles.title}`}>{writeups.title}</h2>
        <p className="lead">{writeups.intro}</p>

        <Chains chains={writeups.chains} copy={writeups.ui} />

        <div className={styles.more}>
          <a href={LINKS.writeups} className="button">
            {writeups.all}
          </a>
          <p>
            {writeups.profiles} <a href={LINKS.hackTheBox} className="textLink">Hack The Box</a>, <a href={LINKS.tryHackMe} className="textLink">TryHackMe</a>
          </p>
        </div>
      </div>
    </section>
  );
}
