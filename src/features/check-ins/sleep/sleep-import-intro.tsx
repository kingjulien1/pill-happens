import type { Ref } from "react";
import {
  BookOpenText,
  Compass,
  Footprints,
  Globe,
  ImageDown,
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
  ["Sleep Cycle homepage", "https://sleepcycle.com", Globe],
  [
    "Get started with Sleep Cycle",
    "https://sleepcycle.com/onboarding?step=welcome",
    Footprints,
  ],
  ["Take the sleep test", "https://sleepcycle.com/sleep-test", ListChecks],
  ["Explore the app", "https://sleepcycle.com/the-app", Compass],
] as const;

export function SleepImportIntro({
  helpButton,
  helpOpen,
  onOpenHelp,
}: {
  helpButton: Ref<HTMLButtonElement>;
  helpOpen: boolean;
  onOpenHelp: () => void;
}) {
  return (
    <div className={styles.intro}>
      <NoticeSection className={styles.compatibility}>
        <Info size={16} aria-hidden="true" />
        <strong>Automatic import needs a Sleep Cycle report.</strong>
      </NoticeSection>
      <p className={styles.roadmap}>
        <span>Coming next for automatic import: </span>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.apple.com/health/"
        >
          Apple Health
        </a>
        ,{" "}
        <a target="_blank" rel="noreferrer" href="https://ouraring.com/">
          Oura
        </a>
        <span> and </span>
        <a target="_blank" rel="noreferrer" href="https://connect.garmin.com/">
          Garmin Connect
        </a>
        .
      </p>
      <div className={styles.guide}>
        <div className={styles.guideHeading}>
          <h4>
            Nightly report <small>· One image</small>
          </h4>
          <b>Review first</b>
        </div>
        <p>
          Share the full portrait report from Sleep Cycle, including the score,
          graph and tiles.
        </p>
        <p>
          Check the readings before saving. Using another tracker? Enter its
          numbers by hand below.
        </p>
      </div>
      <div className={styles.choiceDivider}>
        <span>
          <SleepCycleMark size={17} />
          About Sleep Cycle
        </span>
      </div>
      <div className={styles.tools}>
        <nav aria-label="Sleep Cycle resources">
          {resources.map(([label, href, Icon]) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              title={label}
            >
              <Icon aria-hidden="true" />
            </a>
          ))}
        </nav>
        <div>
          <button
            type="button"
            ref={helpButton}
            onClick={onOpenHelp}
            title="How to export the full report"
            aria-label="How to export the full report"
            aria-haspopup="dialog"
            aria-expanded={helpOpen}
            data-sleep-export-help
          >
            <BookOpenText aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className={styles.transition}>
        <ImageDown size={13} aria-hidden="true" /> Paste a copied report or open
        a saved image.
      </p>
      <div className={goalStyles.dividerRocket} aria-hidden="true">
        <SleepCycleMark size={17} />
      </div>
    </div>
  );
}
