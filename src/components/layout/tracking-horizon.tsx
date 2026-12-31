import styles from "./tracking-horizon.module.css";

/** Static tracking-day boundary used by the notification archive. */
export function TrackingHorizon() {
  return <span aria-hidden="true" className={styles.sky}><i className={styles.orb} /></span>;
}
