import styles from "./refresh-intro.module.css";

/** Both the launch animation and Today paint the same two light fields. */
export function IntroAtmosphere({ ambient = false }: { ambient?: boolean }) {
  return (
    <div
      className={ambient ? styles.todayAtmosphere : styles.atmosphere}
      aria-hidden="true"
    >
      <div className={styles.nebula} />
    </div>
  );
}
