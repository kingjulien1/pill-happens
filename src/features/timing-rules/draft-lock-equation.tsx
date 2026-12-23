"use client";

import { CircleDashed, Equal } from "lucide-react";
import { useId, useMemo, useRef, type ReactNode } from "react";
import { toLocalInput } from "@/lib/domain";
import {
  carriedContributions,
  lockContribution,
} from "./calculation/readout-history";
import { elapsedLabel } from "./current-lock";
import { type LockPreview, type TimingWindow } from "./timing-rules";
import { TimingStatusLine } from "./timing-status-line";
import { ClockTime, fixedDuration } from "./timing-values";
import { ClearedStatus } from "./cleared-status";
import styles from "./timing-status.module.css";

function Term({ ms, children }: { ms: number; children: ReactNode }) {
  return (
    <div className={styles.term}>
      <strong>
        {ms > 0 ? (
          fixedDuration(ms)
        ) : (
          <>
            <CircleDashed aria-hidden />
            <span className="sr-only">None</span>
          </>
        )}
      </strong>
      <small>{children}</small>
    </div>
  );
}

/** Both snap pages describe the same rule and the same instant, including when backdating an edit. */
export function DraftLockEquation({
  projection,
  history,
  clock,
  zone,
  name,
}: {
  projection: LockPreview;
  history: readonly TimingWindow[];
  clock: number;
  zone: string;
  name: string;
}) {
  const { at, clears, prior, rule } = projection;
  const { carried, added } = lockContribution(at, clears, prior?.clears);
  const parts = useMemo(
    () => (carried > 0 ? carriedContributions(history, at) : []),
    [carried, history, at],
  );
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  const duration = clears - at;
  const future = clock < at;
  const active = clock < clears;
  const rollover =
    toLocalInput(new Date(clock), zone).slice(0, 10) !==
    toLocalInput(new Date(clears), zone).slice(0, 10);

  function switchPage(toBreakdown: boolean) {
    const node = track.current;
    if (!node) return;
    // The summary is the RTL track's origin. Only this viewport is allowed to scroll.
    node.scrollTo({
      left: toBreakdown ? -node.clientWidth : 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    const target = toBreakdown ? "breakdown" : "summary";
    node
      .querySelector<HTMLButtonElement>(`[data-page="${target}"] button`)
      ?.focus({ preventScroll: true });
  }
  function toggle(toBreakdown: boolean) {
    const label = toBreakdown
      ? "Show carried time breakdown"
      : "Show draft lock total";
    return (
      <button
        type="button"
        className={styles.switchPage}
        aria-label={label}
        title={label}
        aria-controls={id + (toBreakdown ? "-breakdown" : "-summary")}
        onClick={() => switchPage(toBreakdown)}
      >
        <Equal aria-hidden />
      </button>
    );
  }

  return (
    <section
      className={styles.equation}
      data-tone="draft"
      aria-label="Projected timing lock"
    >
      <div
        className={styles.pages}
        ref={track}
        dir="rtl"
        data-base-ui-swipe-ignore=""
      >
        <div
          className={styles.page}
          dir="ltr"
          id={id + "-summary"}
          data-page="summary"
        >
          {carried > 0 && toggle(true)}
          <div className={styles.terms}>
            {carried > 0 && (
              <>
                <Term ms={carried}>Carried</Term>
                <span className={styles.operator}>+</span>
              </>
            )}
            <Term ms={added}>Draft adds</Term>
            <span className={styles.operator}>=</span>
            <Term ms={duration}>
              {duration >= rule.minutes * 60_000
                ? "Total at cap"
                : "Total lock"}
            </Term>
          </div>
        </div>
        {carried > 0 && (
          <div
            className={styles.page}
            dir="ltr"
            id={id + "-breakdown"}
            data-page="breakdown"
          >
            <div
              className={styles.sources}
              role="list"
              aria-label="Saved intakes contributing to carried time"
            >
              {parts.map(({ window, remaining }, index) => (
                <div role="listitem" key={window.entry.id}>
                  {index > 0 && <span className={styles.operator}>+</span>}
                  <Term ms={remaining}>
                    <ClockTime
                      at={window.at}
                      zone={zone}
                      showDay={
                        toLocalInput(new Date(window.at), zone).slice(0, 10) !==
                        toLocalInput(new Date(at), zone).slice(0, 10)
                      }
                    />
                    {rule.scope !== "medication" && (
                      <span>{window.entry.medicationName}</span>
                    )}
                  </Term>
                </div>
              ))}
            </div>
            {toggle(false)}
          </div>
        )}
      </div>
      {active ? (
        <TimingStatusLine active compact>
          <span title={name}>{name}</span>
          <span aria-hidden>−</span>
          <span>
            {future
              ? fixedDuration(duration) + " at start"
              : elapsedLabel(Math.ceil((clears - clock) / 1000) * 1000) +
                " left now"}
          </span>
          <span>
            · Clears <ClockTime at={clears} zone={zone} showDay={rollover} />
          </span>
        </TimingStatusLine>
      ) : (
        <ClearedStatus name={name} clears={clears} now={clock} zone={zone} />
      )}
    </section>
  );
}
