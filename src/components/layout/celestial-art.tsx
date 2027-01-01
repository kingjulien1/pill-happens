import type { CSSProperties, ReactNode } from "react";
import type { BodyKind } from "./horizon-motion";
import styles from "./today-horizons.module.css";

// Staggered coordinates are stable across hydration. Each meteor alternates
// between two tracks, so successive passes cross different parts of the sky.
const stars = [[4, 33], [10, 78], [18, 12], [24, 53], [37, 88], [43, 35],
  [52, 16], [61, 69], [69, 46], [78, 91], [85, 24], [94, 60]];
const meteorTracks = [
  { x: 6, y: 58, nextX: 68, nextY: 28, angle: -22, period: 29, delay: -2 },
  { x: 34, y: 18, nextX: 82, nextY: 73, angle: 19, period: 37, delay: -25 },
  { x: 50, y: 83, nextX: 13, nextY: 34, angle: -31, period: 43, delay: -12 },
];

export function NightSky() {
  return (
    <span className={styles.stars} aria-hidden="true">
      {stars.map(([x, y], i) => (
        <i key={x} className={styles.star} style={{
          left: x + "%", top: y + "%", "--cycle": (7 + ((i * 7) % 20) / 10) + "s",
          animationDelay: -(i * 1.13) + "s",
        } as CSSProperties} />
      ))}
      {meteorTracks.map(({ x, y, nextX, nextY, angle, period, delay }) => (
        <i key={x} className={styles.meteor} style={{
          "--origin-x": x + "%", "--origin-y": y + "%",
          "--next-x": nextX + "%", "--next-y": nextY + "%",
          "--angle": angle + "deg", "--cycle": period + "s", "--delay": delay + "s",
        } as CSSProperties} />
      ))}
    </span>
  );
}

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
        <span className={styles.coronaDrift} aria-hidden="true">
          <span className={styles.corona} />
          <span className={styles.streamers} />
          <span className={styles.ejecta}><i /><i /><i /></span>
          <span className={styles.chromosphere} />
        </span>
      )}
      <div className={styles.disc}>{children}</div>
    </>
  );
}
