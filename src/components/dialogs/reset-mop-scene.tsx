import type { CSSProperties } from "react";
import { CircleCheck } from "lucide-react";
import { DraftMop } from "./draft-mop";
import { RESET_EXIT_MS, RESET_WIPE_MS } from "./use-dialog-sweep-frame";
import styles from "./dialog-reset-sweep.module.css";

// Stagger alternating diamond glints and short rays around the cleared surface.
const glints = [
  [14, 22],
  [72, 12],
  [89, 38],
  [27, 68],
  [54, 25],
  [74, 79],
  [9, 49],
  [89, 64],
  [41, 84],
  [32, 37],
  [59, 56],
  [17, 86],
  [78, 45],
  [48, 13],
  [37, 58],
  [61, 90],
];

export function ResetMopScene() {
  return (
    <div
      className={styles.scene}
      style={
        {
          "--wipe": RESET_WIPE_MS + "ms",
          "--exit": RESET_EXIT_MS + "ms",
        } as CSSProperties
      }
    >
      <div className={styles.cleared} />
      <div className={styles.violet} />
      <div className={styles.carriage}>
        <DraftMop compact />
      </div>
      <div className={styles.success}>
        <div className={styles.stamp}>
          <DraftMop compact />
        </div>
        <span className={styles.seal}>
          <CircleCheck /> Draft Reset
        </span>
      </div>
      <div className={styles.glints}>
        {glints.map(([x, y], i) => (
          <i
            key={x}
            style={
              {
                left: x + "%",
                top: y + "%",
                "--delay": (i % 5) * 55 + "ms",
                "--turn": i * 31 + "deg",
                "--size": (i % 3) * 3 + 9 + "px",
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
