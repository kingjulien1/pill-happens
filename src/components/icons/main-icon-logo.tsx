/** Original four-pocket mark. Each interior seam curls into the central join. */
import { OutlinedLogo, type OutlinedLogoProps } from "./outlined-logo";
import styles from "./branding-outlined.module.css";

const seam = "M64 22 C83 40 94 69 70 66 Q67 65 64 63";

// Rotating one shared edge per pocket keeps adjacent outlines from doubling up.
const artwork = [0, 90, 180, 270].map((turn) => (
  <g key={turn} transform={`rotate(${turn} 64 63)`}>
    <path className={styles.seam} d={seam} />
  </g>
));

/** Accepts the shared SVG sizing, stroke, animation and accessibility props. */
export function MainIconLogo(props: OutlinedLogoProps) {
  return <OutlinedLogo {...props}>{artwork}</OutlinedLogo>;
}
