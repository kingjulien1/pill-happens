"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  Fragment,
} from "react";
import { ChevronDown, TimerReset } from "lucide-react";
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
  occupiedHistory,
} from "./lib/notification-history-intervals";
import { HistoryCard } from "./notification-history-card";
import { TrackingHorizon } from "@/components/layout/tracking-horizon";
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

/** The shell swings from its crown. The independently suspended clapper trails
 * the shell and the two small sound waves follow the clapper’s strikes. */
function QuietBell() {
  const brass = useId();
  return (
    <svg
      className={styles.quietArt}
      width="174"
      height="103"
      viewBox="0 0 174 103"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={brass} x1="0" x2="1" y1=".15" y2=".3">
          <stop stopColor="#925022" />
          <stop offset=".23" stopColor="#e9a648" />
          <stop offset=".4" stopColor="#fff0b0" />
          <stop offset=".57" stopColor="#f4c769" />
          <stop offset=".85" stopColor="#b77531" />
          <stop offset="1" stopColor="#e7ad55" />
        </linearGradient>
      </defs>
      <ellipse
        cx="87"
        cy="85"
        rx="22"
        ry="3"
        fill="currentColor"
        opacity=".09"
      />
      <g stroke="#d4a956" strokeWidth="1.7" strokeLinecap="round">
        <path
          className={styles.waveLeft}
          d="M56 59q-4-4-5-10m-3 15q-6-5-7-12"
        />
        <path className={styles.waveRight} d="M118 59q4-4 5-10m3 15q6-5 7-12" />
      </g>
      <g className={styles.bellSwing}>
        <g className={styles.clapper}>
          <path d="M87 31v38" stroke="#996024" strokeWidth="3" />
          <circle cx="87" cy="69" r="5" fill="#bc7e38" stroke="#6b421e" />
        </g>
        <g stroke="#74471e" strokeWidth="1.5" strokeLinejoin="round">
          <path
            d="M83 29v-7a4 4 0 0 1 8 0v7"
            stroke="#d39a45"
            strokeWidth="3.5"
          />
          <path
            d="M60 64c7-8 8-12 9-22a18 18 0 0 1 36 0c1 10 2 14 9 22-10 5-44 5-54 0Z"
            fill={`url(#${brass})`}
          />
          <path d="M60 64q27 7 54 0v3q-27 7-54 0Z" fill="#c59043" />
        </g>
        <path
          d="M75 44q1-9 7-12m-18 29q22 5 46 0"
          stroke="#fff1bc"
          strokeLinecap="round"
          opacity=".8"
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
    () => intervalNotices(notices, all, day.reset),
    [notices, all, day.reset],
  );
  const { visible, next: nextIndex } = occupiedHistory(groups, depth);
  const latest = groups[visible[0]]?.[0]?.createdAt;
  const top = Math.max(anchor, latest ?? anchor);
  const next = nextIndex === undefined ? undefined : all[nextIndex];
  const historyStart = all[all.length - 1].start;
  const oldest = visible.length
    ? all[visible[visible.length - 1]].start
    : historyStart;
  const total = visible.reduce((sum, i) => sum + groups[i].length, 0);
  const firstUpper =
    visible.length && visible[0] !== 0 ? all[visible[0]].end : top;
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
  // Store the first occupied window as the reveal cursor so later arrivals
  // can appear above it without hiding receipts that were already visible.
  if (!visible.length && nextIndex !== undefined) setDepth(nextIndex + 1);
  return (
    <section className={styles.history} aria-label="Notification history">
      <header className={styles.heading}>
        <div className={styles.title}>
          <h2>Notification history</h2>
          <p>{historyDuration(top - oldest)} in view</p>
        </div>
        <div className={styles.tally}>
          <b key={total}>
            {total} {total === 1 ? "notice" : "notices"}
          </b>
          <small>
            {latest === undefined ? (
              "None in view"
            ) : (
              <>
                Latest <Time at={latest} zone={zone} />
              </>
            )}
          </small>
        </div>
      </header>
      <span className="sr-only" role="status">
        {total} {total === 1 ? "notification" : "notifications"} shown.{" "}
        {next ? "" : "End of available history."}
      </span>
      <Boundary start={firstUpper} zone={zone} />
      {!visible.length && (
        <>
          <div className={styles.empty}>
            <QuietBell />
            <h3>The bell’s off duty.</h3>
            <p>
              No notifications from <Time at={oldest} zone={zone} /> to{" "}
              <Time at={top} zone={zone} />.
            </p>
          </div>
          {oldest !== top && <Boundary start={oldest} end={top} zone={zone} />}
        </>
      )}
      {visible.map((index) => {
        const group = groups[index];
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
              <ol data-history-list>
                {group.map((notice) => (
                  <li key={notice.key}>
                    <HistoryCard notice={notice} zone={zone} />
                  </li>
                ))}
              </ol>
            </div>
            {range.start !== upper && (
              <Boundary start={range.start} end={upper} zone={zone} />
            )}
          </Fragment>
        );
      })}
      {next && nextIndex !== undefined ? (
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
            setDepth(nextIndex + 1);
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
        <footer className={styles.dawn} data-history-dawn>
          <TrackingHorizon />
          <div>
            <strong>
              {historyStart === day.start
                ? "The start of your tracking day"
                : "You’ve reached 24 hours."}
            </strong>
            <p>
              {historyStart === day.start
                ? "06:00 · Daybreak"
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
