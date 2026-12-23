import { ArrowDown, BookCheck, Compass, CornerRightDown, Images, Info, Rocket } from "lucide-react";
import { NoticeSection } from "@/components/ui/notice-section";
import styles from "./sleep-cycle-import.module.css";

export function SleepCycleMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <use href="/icons/sleep-cycle.svg#mark" />
    </svg>
  );
}

const resources = [
  ["Home", "Sleep Cycle homepage", "https://sleepcycle.com", SleepCycleMark],
  ["App", "Explore the Sleep Cycle app", "https://sleepcycle.com/the-app", Compass],
  ["Start", "Get started with Sleep Cycle", "https://sleepcycle.com/onboarding?step=welcome", Rocket],
  ["Test", "Take the sleep test", "https://sleepcycle.com/sleep-test", BookCheck],
] as const;

export function SleepImportIntro({
  exampleOpen,
  onOpenExample,
}: {
  exampleOpen: boolean;
  onOpenExample: (trigger: HTMLButtonElement) => void;
}) {
  const exampleProps = {
    type: "button" as const,
    title: "View an example Sleep Cycle report",
    "aria-haspopup": "dialog" as const,
    "aria-expanded": exampleOpen,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => onOpenExample(event.currentTarget),
  };

  return (
    <>
      <div className={styles.noticeBackdrop}>
        <NoticeSection className={styles.compatibility}>
          <div className={styles.noticeHeading}>
            <SleepCycleMark size={27} />
            <strong>Automatic import needs a Sleep Cycle report.</strong>
            <button {...exampleProps} className={styles.infoButton} aria-label="About the report: view an example">
              <Info size={18.5} strokeWidth={2.36} aria-hidden="true" />
            </button>
          </div>
          <p className={styles.roadmap}>Use the full portrait image so the import can read the graph and sleep stages. More trackers are coming. Until then, you can enter their readings by hand.</p>
          <nav className={styles.tools} aria-label="Sleep Cycle resources">
            {resources.map(([shortLabel, label, href, Icon]) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>
                <span className={styles.toolIcon}><Icon size={17.2} aria-hidden="true" /></span>
                <span className={styles.toolLabel}>{shortLabel}</span>
              </a>
            ))}
            <button {...exampleProps} aria-label="View an example Sleep Cycle report">
              <span className={styles.toolIcon}>
                <Images size={17.2} aria-hidden="true" />
              </span>
              <span className={styles.toolLabel}>Example</span>
            </button>
          </nav>
        </NoticeSection>
      </div>
      <p className={styles.suggestion}>
        <small>we suggest you to <CornerRightDown aria-hidden="true" strokeWidth={2.92} /></small>
        <strong>Review your imported Report values</strong>
        <ArrowDown className="motion-safe:animate-bounce [--animate-bounce:bounce_1.35s_infinite]" size={21} strokeWidth={2.2} aria-hidden="true" />
      </p>
    </>
  );
}
