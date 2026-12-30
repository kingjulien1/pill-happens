import styles from "./intro-atmosphere.module.css";

/** The lowest light fields in the Today canvas. */
export function IntroAtmosphere() {
  return (
    <div className={styles.todayAtmosphere} aria-hidden="true">
      <div className={styles.nebula} />
    </div>
  );
}
