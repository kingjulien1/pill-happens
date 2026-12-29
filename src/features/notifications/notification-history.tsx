"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  Fragment,
} from "react";
import { Bell, ChevronDown, History, Sunrise, TimerReset } from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { dayKey, toLocalInput } from "@/lib/domain";
import { INTAKE_ACTION_GEOMETRY } from "@/lib/design/action-button-system";
import {
  emptyRecentSnapshot,
  recentSnapshot,
  refreshRecent,
  subscribeRecent,
} from "./lib/recent-notifications";
import {
  historyDay,
  historyDuration,
  historyIntervals,
  intervalNotices,
} from "./lib/notification-history-intervals";
import { HistoryCard } from "./notification-history-card";
import styles from "./notification-history.module.css";

function clock(at: number, zone: string) {
  return toLocalInput(new Date(at), zone).slice(11);
}
function Time({
  at,
  zone,
  dominant = false,
}: {
  at: number;
  zone: string;
  dominant?: boolean;
}) {
  return (
    <time
      dateTime={new Date(at).toISOString()}
      className={
        dominant ? "intake-card-time " + styles.activeClock : undefined
      }
    >
      {clock(at, zone)}
    </time>
  );
}
function offset(at: number, zone: string) {
  return new Intl.DateTimeFormat("en", {
    timeZone: zone,
    timeZoneName: "shortOffset",
  })
    .formatToParts(at)
    .find((part) => part.type === "timeZoneName")?.value;
}
function Boundary({
  start,
  end,
  zone,
}: {
  start: number;
  end?: number;
  zone: string;
}) {
  const crossesOffset =
    end !== undefined && offset(start, zone) !== offset(end, zone);
  const localStart = toLocalInput(new Date(start), zone);
  const crossesMidnight =
    end !== undefined &&
    localStart.slice(0, 10) !== toLocalInput(new Date(end), zone).slice(0, 10);
  return (
    <div
      className={styles.boundary}
      role="group"
      aria-label={end === undefined ? "Newest boundary" : "Interval beginning"}
    >
      <div>
        <Time at={start} zone={zone} dominant />
        {crossesOffset && <small>{offset(start, zone)}</small>}
        {end !== undefined && (
          <>
            <i aria-hidden="true" />
            <span>{historyDuration(end - start)}</span>
            <i aria-hidden="true" />
            <span>
              <Time at={end} zone={zone} />
              {crossesOffset && " " + offset(end, zone)}
            </span>
          </>
        )}
      </div>
      {crossesMidnight && (
        <small className={styles.midnight}>
          Across midnight · {localStart.slice(5, 10)} to{" "}
          {toLocalInput(new Date(end!), zone).slice(5, 10)}
        </small>
      )}
    </div>
  );
}

/** An original bell suspended above two echo arcs. All artwork is decorative, including its motion. */
function QuietBell() {
  return (
    <svg
      className={styles.quietArt}
      width="174"
      height="103"
      viewBox="0 0 174 103"
      fill="none"
      aria-hidden="true"
    >
      <g className={styles.echo} stroke="currentColor">
        <path d="M37 68c17 21 81 21 100 0" />
        <path d="M47 75c17 15 62 15 80 0" />
      </g>
      <g fill="currentColor" opacity=".65">
        <circle cx="32" cy="33" r="1.5" />
        <circle cx="145" cy="50" r="1.2" />
        <path d="m122 14 1.2 3.8 3.8 1.2-3.8 1.2-1.2 3.8-1.2-3.8-3.8-1.2 3.8-1.2Z" />
      </g>
      <g
        className={styles.bellSwing}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      >
        <path d="M82 28v-4a5 5 0 0 1 10 0v4" fill="var(--bell-crown)" />
        <path
          d="M61 65c7-8 7-13 8-22a18 18 0 0 1 36 0c1 9 2 14 8 22-11 5-40 5-52 0Z"
          fill="var(--bell-fill)"
        />
        <path
          d="M81 71c2 6 10 6 12 0M75 43c0-5 3-10 7-11"
          strokeLinecap="round"
        />
        <path
          d="M60 59c-4-3-7-8-7-13m62 9c4-3 6-7 6-11"
          strokeWidth="1.3"
          opacity=".6"
        />
      </g>
    </svg>
  );
}

function Timeline({ scope, zone }: { scope: string; zone: string }) {
  const [anchor] = useState(Date.now);
  const day = useMemo(() => historyDay(anchor, zone), [anchor, zone]);
  const all = useMemo(() => {
    const ranges = historyIntervals(anchor, day.start);
    return ranges.length ? ranges : [{ start: day.start, end: anchor }];
  }, [anchor, day.start]);
  const read = useCallback(() => recentSnapshot(scope), [scope]);
  const notices = useSyncExternalStore(
    subscribeRecent,
    read,
    emptyRecentSnapshot,
  );
  const [depth, setDepth] = useState(1);
  const lastPress = useRef(-Infinity);
  const keyboardReveal = useRef(false);
  const newInterval = useRef<HTMLDivElement>(null);
  const groups = useMemo(
    () => intervalNotices(notices, all.slice(0, depth), day.reset),
    [notices, all, depth, day.reset],
  );
  const latest =
    groups[0][0]?.createdAt ??
    groups.find((group) => group.length)?.[0].createdAt;
  const top = Math.max(anchor, latest ?? anchor);
  const next = all[depth];
  const oldest = all[depth - 1].start;
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  useEffect(() => {
    refreshRecent();
    const refresh = () => {
      if (!document.hidden) refreshRecent();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  useLayoutEffect(() => {
    if (keyboardReveal.current) {
      const interval = newInterval.current;
      const target =
        interval?.querySelector<HTMLElement>("button, article, p") ?? interval;
      if (target) {
        if (!target.matches("button")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "nearest" });
      }
      keyboardReveal.current = false;
    }
  }, [depth]);
  return (
    <section className={styles.history} aria-label="Notification history">
      <header className={styles.heading}>
        <div className={styles.emblem} aria-hidden="true">
          <History size={27} />
        </div>
        <div className={styles.title}>
          <h2>Notification history</h2>
          <p>
            {historyDuration(top - oldest)} in view
            {latest !== undefined && (
              <>
                {" "}
                <span>·</span> Latest <Time at={latest} zone={zone} />
              </>
            )}
          </p>
        </div>
        <div className={styles.tally}>
          <b key={total}>{total}</b>
          <small>{total === 1 ? "notice" : "notices"}</small>
        </div>
      </header>
      <span className="sr-only" role="status">
        {total} {total === 1 ? "notification" : "notifications"} shown.{" "}
        {next ? "" : "End of available history."}
      </span>
      <Boundary start={top} zone={zone} />
      {groups.map((group, index) => {
        const range = all[index];
        const upper = index === 0 ? top : range.end;
        return (
          <Fragment key={range.start}>
            <div
              className={styles.interval}
              tabIndex={-1}
              ref={index === depth - 1 ? newInterval : undefined}
              role="group"
              aria-label={`Notifications from ${clock(range.start, zone)} to ${clock(upper, zone)}`}
            >
              {group.length ? (
                <ol data-history-list>
                  {group.map((notice) => (
                    <li key={notice.key}>
                      <HistoryCard notice={notice} zone={zone} />
                    </li>
                  ))}
                </ol>
              ) : index === 0 ? (
                <div className={styles.empty}>
                  <QuietBell />
                  <h3>The bell’s off duty.</h3>
                  <p>
                    No notifications from <Time at={range.start} zone={zone} />{" "}
                    to <Time at={upper} zone={zone} />.
                  </p>
                </div>
              ) : (
                <p className={styles.quiet}>
                  <Bell size={13} aria-hidden="true" /> A quiet stretch. No
                  notifications.
                </p>
              )}
            </div>
            {range.start !== upper && (
              <Boundary start={range.start} end={upper} zone={zone} />
            )}
          </Fragment>
        );
      })}
      {next ? (
        <button
          type="button"
          className={styles.earlier}
          style={{
            minHeight: INTAKE_ACTION_GEOMETRY.height,
            borderRadius: INTAKE_ACTION_GEOMETRY.radius,
          }}
          onClick={(event) => {
            const now = performance.now();
            if (now - lastPress.current < 350) return;
            lastPress.current = now;
            keyboardReveal.current = event.detail === 0;
            setDepth(Math.min(depth + 1, all.length));
          }}
        >
          <TimerReset aria-hidden="true" />
          <span>
            <strong>Show earlier notifications</strong>
            <small>
              {clock(next.start, zone)} – {clock(next.end, zone)} ·{" "}
              {historyDuration(next.end - next.start)}
            </small>
          </span>
          <ChevronDown aria-hidden="true" />
        </button>
      ) : (
        <footer className={styles.dawn}>
          <Sunrise aria-hidden="true" />
          <div>
            <strong>
              {oldest === day.start
                ? "Daybreak. Back to the beginning."
                : "You’ve reached 24 hours."}
            </strong>
            <p>
              {oldest === day.start
                ? "Your tracking day began at 06:00."
                : "The clocks changed during this tracking day."}
            </p>
          </div>
        </footer>
      )}
    </section>
  );
}
export function NotificationHistory() {
  const { data, now, notificationScope } = useJournal();
  if (!data || !now)
    return (
      <p role="status" className={styles.loading}>
        Opening notification history…
      </p>
    );
  const zone = data.settings.timezone;
  // The provider updates on each minute, pageshow and visibility change (including suspended PWAs).
  return (
    <Timeline
      key={notificationScope + ":" + zone + ":" + dayKey(now, zone)}
      scope={notificationScope}
      zone={zone}
    />
  );
}
