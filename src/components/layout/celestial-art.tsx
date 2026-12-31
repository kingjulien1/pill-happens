import type { ReactNode } from "react";
import type { BodyKind } from "./horizon-motion";
import styles from "./today-horizons.module.css";

/** Identical artwork on both sides of the launch transition. The still is
 * rendered from the globe shader and stays underneath the live mesh. */
export function CelestialArt({
  kind,
  children,
}: {
  kind: BodyKind;
  children?: ReactNode;
}) {
  return (
    <>
      <span className={styles.halo} />
      <span className={styles.atmosphere} />
      <span className={styles.limb} />
      {kind === "sun" && (
        <span className={styles.corona} aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <span className={styles.ray} key={i} />
          ))}
        </span>
      )}
      <div className={styles.disc}>{children}</div>
    </>
  );
}
