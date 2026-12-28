import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  FilePenLine,
  Library,
  Plus,
} from "lucide-react";
import { useMemo, type CSSProperties } from "react";
import { newIntakeDrafts } from "@/features/intakes/lib/intake-form-draft";
import { formatDay, toLocalInput } from "@/lib/domain";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import styles from "./empty-intake-day.module.css";

type EmptyDayProps = {
  today: boolean;
  day: string;
  now: Date;
  timeZone: string;
  hasMedication: boolean;
  onLog?: () => void;
};

export function EmptyIntakeDay({ today, day, ...props }: EmptyDayProps) {
  if (today) return <TodayOpening {...props} />;

  return (
    <div className={styles.archive} data-empty-intake-day>
      <BookOpen size={19} aria-hidden />
      <p>
        No intakes recorded for{" "}
        <time dateTime={day}>
          {formatDay(day, {
            weekday: undefined,
            month: "short",
            day: "numeric",
          })}
        </time>
        .
      </p>
      {props.onLog && (
        <button
          type="button"
          onClick={props.onLog}
          aria-label="Log an intake for this day"
          aria-haspopup="dialog"
        >
          <Plus size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

function TodayOpening({
  now,
  timeZone,
  hasMedication,
  onLog,
}: Omit<EmptyDayProps, "today" | "day">) {
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, (snapshot) => snapshot.drafts);
  const draftCount = useMemo(() => newIntakeDrafts(drafts).length, [drafts]);
  const clock = toLocalInput(now, timeZone).slice(11);
  const [hours, minutes] = clock.split(":").map(Number);
  // This is a local clock dial. Repeated DST hours occupy the same clock position.
  const dayFraction = (((hours + 18) % 24) + minutes / 60) / 24;
  const showLog = hasMedication && onLog;
  const ActionIcon = showLog ? (draftCount ? FilePenLine : Plus) : Library;
  const action = (
    <>
      <ActionIcon size={17} aria-hidden />
      <strong>
        {showLog
          ? draftCount
            ? "Continue draft"
            : "Log first intake"
          : "Open medication library"}
      </strong>
      <ArrowRight size={17} aria-hidden />
    </>
  );

  return (
    <section
      className={styles.opening}
      aria-label="Intake timeline"
      data-empty-intake-day
    >
      <div className={styles.sky}>
        <div className={styles.legend}>
          <span>
            <BookOpen size={13} aria-hidden /> Intake timeline
          </span>
          <time dateTime={now.toISOString()} title={timeZone}>
            <Clock3 size={12} aria-hidden /> Now {clock}
          </time>
        </div>
        <div className={styles.cover}>
          <h2>
            No intakes <em>yet.</em>
          </h2>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.halo} />
            <div className={styles.orbit} />
            <div className={styles.disc} />
            <div className={styles.nearOrbit} />
          </div>
        </div>
        <div
          className={styles.scale}
          style={{ "--day-position": dayFraction * 100 + "%" } as CSSProperties}
          aria-hidden="true"
        >
          <div className={styles.ruler}>
            <i />
          </div>
          <div className={styles.labels}>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>00:00</span>
            <span>06:00</span>
          </div>
        </div>
        <span className="sr-only">
          The tracking day runs from 06:00 to 06:00 the following day.
        </span>
      </div>
      <div className={styles.footer}>
        <p>
          {!hasMedication ? (
            "Add a medication to your rotation to start logging."
          ) : draftCount ? (
            <>
              <b>
                {draftCount} saved {draftCount === 1 ? "draft" : "drafts"}
              </b>{" "}
              · Pick up where you left off.
            </>
          ) : (
            "Record the time and amount you took."
          )}
        </p>
        {showLog ? (
          <button
            type="button"
            className={styles.action}
            data-intake-launch
            aria-haspopup="dialog"
            onClick={onLog}
          >
            {action}
          </button>
        ) : (
          <Link className={styles.action} href="/medications">
            {action}
          </Link>
        )}
      </div>
    </section>
  );
}
