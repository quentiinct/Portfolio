import styles from "./Grain.module.css";

/** A light film grain in the background. Comes last in the page, to cover the background of the first screen too. */
export function Grain() {
  return <div className={styles.grain} aria-hidden="true" />;
}
