import type { Content } from "@/content/types";
import { Keyring } from "./Keyring";
import styles from "./Path.module.css";

export function Path({ content }: { content: Content }) {
  const { path } = content;
  return (
    <section id="parcours" className={`section ${styles.path}`}>
      <div className="wrap">
        <h2 className="unveil">{path.title}</h2>
        <Keyring credentials={path.credentials} />
        <div className={`rise ${styles.topics}`}>
          <h3 className={styles.topicsTitle}>{path.topicsTitle}</h3>
          <dl>
            {path.topics.map((topic) => (
              <div key={topic.name} className={styles.topic}>
                <dt>{topic.name}</dt>
                <dd>{topic.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
