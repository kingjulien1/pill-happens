/** Two opposing curls joined across a gentler diagonal in the original silhouette. */
import { OutlinedLogo, type OutlinedLogoProps } from "./outlined-logo";
import styles from "./branding-outlined.module.css";

// Each path runs through the crossing in one piece. Opposite control points
// share a tangent there, so thick strokes meet without a kink or stacked caps.
const artwork = (
  <>
    <path
      className={styles.curls}
      d="M105 63 C87 82 58 93 61 69 Q62 66 64 63 Q66 60 67 57 C70 33 41 44 23 63"
    />
    <path
      className={styles.sweep}
      d="M64 22 C80 38 51 49 64 63 S48 88 64 104"
    />
  </>
);

/** Accepts the same size, stroke, animation and accessible name as MainIconLogo. */
export function SecIconLogo(props: OutlinedLogoProps) {
  return <OutlinedLogo {...props}>{artwork}</OutlinedLogo>;
}
