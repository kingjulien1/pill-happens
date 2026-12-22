import type { ReactNode } from "react";
import styles from "./library-summary.module.css";

/** A quiet two-sided heading above a collection. Both values stay on the same baseline. */
export function CollectionHeading({
  title,
  detail,
}: {
  title: ReactNode;
  detail: ReactNode;
}) {
  return (
    <div className={styles.collection}>
      <h2>{title}</h2>
      <span>{detail}</span>
    </div>
  );
}

export function LibrarySummary({
  title,
  value,
  detail,
  detailValue,
}: {
  title: ReactNode;
  value: ReactNode;
  detail: ReactNode;
  detailValue: ReactNode;
}) {
  return (
    <header className={styles.header} data-library-summary>
      <div className={styles.primary}>
        <h2>{title}</h2>
        <div>{value}</div>
      </div>
      <div className={styles.secondary}>
        <span>{detail}</span>
        <span>{detailValue}</span>
      </div>
      <hr />
    </header>
  );
}
