import { useState, type RefObject } from "react";
import Image from "next/image";
import { Maximize2, Minimize2 } from "lucide-react";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import checkInStyles from "../daily-check-in.module.css";
import styles from "./sleep-report-example.module.css";

export function SleepReportExample({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const [expanded, setExpanded] = useState(false);
  const ZoomIcon = expanded ? Minimize2 : Maximize2;
  return (
    <ThemedDialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(visible) => { if (!visible) setExpanded(false); }}
      paletteClassName={checkInStyles.checkInDialog}
      title="Example Nightly Report"
      description="Keep the whole portrait when you export yours, from the score at the top to the Sleep Cycle logo at the bottom."
      returnFocus={returnFocus}
      showFooterNavigation={false}
    >
      <ol className={styles.steps} aria-label="Copy your nightly report in three steps">
        <li>In Sleep Cycle’s Journal, open the night you want.</li>
        <li>Tap Share and choose the full portrait report shown below.</li>
        <li>Choose <strong>Copy Image</strong>, then return here and tap <strong>Paste Report</strong>. For Photos or Files, choose <strong>Save Image</strong> instead.</li>
      </ol>
      <figure className={styles.viewer}>
        <figcaption className={styles.toolbar}>
          <span>Sleep Cycle <span aria-hidden="true">·</span> One night</span>
          <button type="button" onClick={() => setExpanded(!expanded)} aria-pressed={expanded} aria-label="Enlarge report">
            <ZoomIcon size={14} aria-hidden="true" />
            {expanded ? "Fit report" : "Enlarge"}
          </button>
        </figcaption>
        <div className={styles.mat} data-expanded={expanded}>
          <Image
            src="/examples/sleep-cycle-night.webp"
            width={1285}
            height={2450}
            unoptimized
            alt="Example Sleep Cycle report. Score 96, bedtime 23:50, wake time 12:05. The graph is followed by awake, dream, light and deep sleep totals, then timing and sound tiles."
          />
        </div>
      </figure>
    </ThemedDialog>
  );
}
