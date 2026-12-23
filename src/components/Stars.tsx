import styles from "./Stars.module.css";

/** The sky behind the whole page. The first screen covers it with its own, bent by the black hole. */
export function Stars() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <span className={styles.far} />
      <span className={styles.near} />
    </div>
  );
}
