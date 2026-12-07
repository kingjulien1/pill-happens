import type { Ref } from "react";
import { ArrowUpRight, BookOpenText, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./sleep-cycle-import.module.css";

export function SleepCycleMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <use href="/icons/sleep-cycle.svg#mark" />
    </svg>
  );
}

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
      <aside
        className={styles.compatibility}
        aria-label="Tracker compatibility"
      >
        <Info size={16} aria-hidden="true" />
        <div>
          <strong>Automatic import requires the Sleep Cycle app.</strong>
          <p>
            You can enter readings from any sleep tracker by hand in the fields
            below. We’re working on automatic import for more trackers.
          </p>
          <a
            href="https://sleepcycle.com/onboarding?step=welcome"
            target="_blank"
            rel="noreferrer"
          >
            Get started with Sleep Cycle{" "}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </aside>

      <div className={styles.readGuide}>
        <div className={styles.guideHeader}>
          <Button
            ref={helpButton}
            type="button"
            variant="ghost"
            size="icon"
            className={styles.headingHelp}
            onClick={onOpenHelp}
            aria-label="How to export the full report"
            aria-haspopup="dialog"
            aria-expanded={helpOpen}
            title="How to export the full report"
            data-sleep-export-help
          >
            <BookOpenText className={styles.helpIcon} aria-hidden="true" />
          </Button>
          <div className={styles.guideTitles}>
            <div className={styles.guideTitleRow}>
              <h4>A Clearer Read</h4>
              <span className={styles.guideTag}>Guide</span>
            </div>
            <p>One night, one image</p>
          </div>
        </div>
        <p className={styles.guideCopy}>
          Keep the score, graph and every tile in the portrait image. You can
          check uncertain readings now or return to your review draft later.
        </p>
      </div>

      <section className={styles.tracker} aria-label="About Sleep Cycle">
        <h4>About the tracker</h4>
        <a
          className={styles.trackerLink}
          href="https://sleepcycle.com"
          target="_blank"
          rel="noreferrer"
        >
          <span className={styles.trackerMark}>
            <SleepCycleMark size={25} />
          </span>
          <span className={styles.trackerCopy}>
            <strong>Sleep Cycle</strong>
            <small>sleepcycle.com</small>
          </span>
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
        <p>
          Sleep Cycle uses your phone to track sleep stages and wake-ups. Its
          nightly report brings those readings into your morning check-in.
        </p>
        <div className={styles.trackerLinks}>
          <a
            href="https://sleepcycle.com/the-app"
            target="_blank"
            rel="noreferrer"
          >
            Explore the app <ArrowUpRight size={12} aria-hidden="true" />
          </a>
          <a
            href="https://sleepcycle.com/sleep-test"
            target="_blank"
            rel="noreferrer"
          >
            Take the sleep test <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
