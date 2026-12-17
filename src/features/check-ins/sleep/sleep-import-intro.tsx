import {
  BookOpenText,
  Compass,
  Footprints,
  Globe,
  Image as ImageIcon,
  Info,
  ListChecks,
} from "lucide-react";
import { NoticeSection } from "@/components/ui/notice-section";
import goalStyles from "@/features/goals/day-goals.module.css";
import styles from "./sleep-cycle-import.module.css";

export function SleepCycleMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <use href="/icons/sleep-cycle.svg#mark" />
    </svg>
  );
}

const resources = [
  ["Home", "Sleep Cycle homepage", "https://sleepcycle.com", Globe],
  [
    "Start",
    "Get started with Sleep Cycle",
    "https://sleepcycle.com/onboarding?step=welcome",
    Footprints,
  ],
  ["Test", "Take the sleep test", "https://sleepcycle.com/sleep-test", ListChecks],
  ["App", "Explore the app", "https://sleepcycle.com/the-app", Compass],
] as const;

const reportTools = [
  ["export", "Export", "How to export the full report", BookOpenText],
  ["example", "Example", "View an example Sleep Cycle report", ImageIcon],
] as const;

export type ReportGuide = (typeof reportTools)[number][0];

export function SleepImportIntro({
  openGuide,
  onOpenGuide,
}: {
  openGuide: ReportGuide | null;
  onOpenGuide: (guide: ReportGuide, trigger: HTMLButtonElement) => void;
}) {
  return (
    <div className={styles.intro}>
      <NoticeSection className={styles.compatibility}>
        <div className={styles.noticeHeading}>
          <Info size={16} aria-hidden="true" />
          <strong>Automatic import needs a Sleep Cycle report.</strong>
        </div>
        <p className={styles.roadmap}>
          <span>Using another tracker? You can enter its readings by hand below. Coming next for automatic import: </span>
          <a target="_blank" rel="noreferrer" href="https://www.apple.com/health/">Apple Health</a>
          <span>, </span>
          <a target="_blank" rel="noreferrer" href="https://ouraring.com/">Oura</a>
          <span> and </span>
          <a target="_blank" rel="noreferrer" href="https://connect.garmin.com/">Garmin Connect</a>
          <span>.</span>
        </p>
      </NoticeSection>
      <div className={styles.guide}>
        <div className={styles.guideHeading}>
          <h4>Import a Full Nightly Report</h4>
          <b>Review first</b>
        </div>
        <p>
          Share the full portrait report from Sleep Cycle, including the score,
          graph and tiles.
        </p>
        <p>
          You can correct individual readings before adding them to your check-in.
        </p>
      </div>
      <div className={styles.tools}>
        <nav aria-label="Sleep Cycle resources">
          {resources.map(([shortLabel, label, href, Icon]) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              title={label}
            >
              <span className={styles.toolIcon}><Icon aria-hidden="true" /></span>
              <span className={styles.toolLabel}>{shortLabel}</span>
            </a>
          ))}
        </nav>
        <div className={styles.reportTools}>
          {reportTools.map(([guide, shortLabel, label, Icon]) => (
            <button
              key={guide}
              type="button"
              onClick={(event) => onOpenGuide(guide, event.currentTarget)}
              title={label}
              aria-label={label}
              aria-haspopup="dialog"
              aria-expanded={openGuide === guide}
              data-sleep-export-help={guide === "export" || undefined}
            >
              <span className={styles.toolIcon}><Icon aria-hidden="true" /></span>
              <span className={styles.toolLabel}>{shortLabel}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={`${goalStyles.dividerRocket} ${styles.reportDivider}`} aria-hidden="true">
        <SleepCycleMark size={17} />
      </div>
    </div>
  );
}
