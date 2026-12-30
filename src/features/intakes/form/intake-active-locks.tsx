"use client";

import { ArrowUpRight, ChevronDown, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { formatDose, toLocalInput, type AppData } from "@/lib/domain";
import {
  activeLockSchedule,
  snapshotTimingIndex,
} from "@/features/timing-rules/calculation/selection-locks";
import {
  intakeRuleLabel,
  intervalText,
  timingScopes,
} from "@/features/timing-rules/timing-rules";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { shelfCoverage } from "../lib/intake-shelf-coverage";
import { IntakeShelf, shelfTimestamp } from "./intake-shelf";
import styles from "./intake-draft-picker.module.css";

export function useActiveIntakeLocks(data: AppData | null) {
  const [now, setNow] = useState(Date.now);
  const schedule = useMemo(
    () => (data ? activeLockSchedule(snapshotTimingIndex(data), now) : null),
    [data, now],
  );
  useEffect(() => {
    if (!schedule) return;
    const refresh = () => setNow(Date.now());
    const timer = Number.isFinite(schedule.nextChange)
      ? setTimeout(
          refresh,
          Math.max(
            0,
            Math.min(2_147_483_647, schedule.nextChange - Date.now()),
          ),
        )
      : undefined;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [schedule]);
  return { active: schedule?.active ?? [], now };
}

export function IntakeActiveLocks({
  data,
  schedule,
  entryId,
}: {
  data: AppData;
  entryId?: string;
  schedule: ReturnType<typeof useActiveIntakeLocks>;
}) {
  // This schedule only contains rules and entries from the confirmed journal snapshot.
  const { active, now } = schedule;
  const details = useRef<HTMLDetailsElement>(null);
  const panelId = useId();
  const { openDialog } = useJournalWorkspace();
  const matching = active.find(({ entry }) => entry.id === entryId);
  // A class-wide rule can cover more medications than the one that started it.
  const activeRules = new Set(active.map(({ rule }) => rule.id));
  const index = snapshotTimingIndex(data);
  const covered = active.length
    ? data.medications.filter((medication) =>
        index
          .forMedication(medication.id)
          .some(({ rule }) => activeRules.has(rule.id)),
      )
    : [];
  const coverage = shelfCoverage([
    ...covered,
    ...active.map(({ entry }) => ({
      id: entry.medicationId,
      form: entry.medicationForm,
    })),
  ]);
  const earliestStart = active.reduce((first, lock) => Math.min(first, lock.at), Infinity);
  const stamp = (value: number) =>
    shelfTimestamp(value, data.settings.timezone, now);
  const clock = (instant: number) => (
    <b>
      <time dateTime={new Date(instant).toISOString()} title={stamp(instant)}>
        {toLocalInput(new Date(instant), data.settings.timezone).slice(11)}
      </time>
    </b>
  );
  const ruleLabel = (rule: (typeof active)[number]["rule"]) =>
    intakeRuleLabel(rule, data.medications);
  const rows = active.map(({ rule, entry, at, clears }) => {
    const current = entry.id === entryId;
    const unit = getMedicationType(entry.medicationForm);
    const target = rule.scope === "medication" ? entry.medicationName : ruleLabel(rule);
    const context = rule.scope === "medication" ? timingScopes.medication : entry.medicationName;
    return (
      <li
        key={rule.id}
        className={styles.lockRow}
        data-current-lock={current || undefined}
        tabIndex={-1}
      >
        <div className={styles.lockHeadline}>
          <div className={styles.lockIdentity}>
            <strong title={target}>{target}</strong>
            <span aria-hidden>·</span>
            <span title={context}>{context}</span>
          </div>
          <span className={styles.timeLeft}>
            {intervalText(Math.ceil((clears - now) / 60_000))}{" "}
            <small>left</small>
          </span>
        </div>
        <div className={styles.timeline}>
          <progress
            aria-label={ruleLabel(rule) + " lock elapsed"}
            max={clears - at}
            value={Math.max(0, now - at)}
          />
        </div>
        <details className={styles.entryDetails}>
          <summary className={styles.clockSummary}>
            <span>
              Logged{" "}
              <time dateTime={new Date(at).toISOString()}>{stamp(at)}</time>
            </span>
            <span className={styles.detailToggle}>
              <ChevronDown aria-hidden /> Details
            </span>
            <span>
              Clears{" "}
              <time dateTime={new Date(clears).toISOString()}>
                {stamp(clears)}
              </time>
            </span>
          </summary>
          <dl>
            <div>
              <dt>Medication</dt>
              <dd>{entry.medicationName}</dd>
            </div>
            <div>
              <dt>{timingScopes[rule.scope]}</dt>
              <dd>{ruleLabel(rule)}</dd>
            </div>
            <div>
              <dt>Logged amount</dt>
              <dd>
                {formatDose(entry.quantity)}{" "}
                {entry.quantity === 1 ? unit.unit : unit.units}
              </dd>
            </div>
            <div>
              <dt>Interval per unit</dt>
              <dd>{intervalText(rule.minutes)}</dd>
            </div>
            <div>
              <dt>Window after this log</dt>
              <dd>{intervalText(Math.ceil((clears - at) / 60_000))}</dd>
            </div>
          </dl>
          <div className={styles.lockActions}>
            {!current && (
              <button
                type="button"
                className={styles.ruleLink}
                aria-label={
                  "Open logged intake for " +
                  entry.medicationName +
                  " at " +
                  stamp(at)
                }
                onClick={() =>
                  openDialog({ kind: "intake-edit", id: entry.id })
                }
              >
                Open intake <ArrowUpRight aria-hidden />
              </button>
            )}
            <Link
              className={styles.ruleLink}
              href={"/timing-rules/" + encodeURIComponent(rule.id)}
            >
              View timing rule <ArrowUpRight aria-hidden />
            </Link>
          </div>
        </details>
      </li>
    );
  });
  return (
    <div>
      <IntakeShelf
        kind="locks"
        count={active.length}
        syncedCount={active.length}
        coverage={coverage}
        rootRef={details}
        panelId={panelId}
        matching={Boolean(matching)}
        detail={
          active.length > 0 && (
            <span className={styles.clearTime} title={`First lock started ${stamp(earliestStart)} · Last lock clears ${stamp(active[active.length - 1].clears)}`}>
              locks active between {clock(earliestStart)} –{" "}
              {clock(active[active.length - 1].clears)}
            </span>
          )
        }
      >
        {active.length ? (
          <ul>{rows}</ul>
        ) : (
          <div className={styles.empty}>
            <ShieldCheck aria-hidden />
            <span>
              {data.timingRules?.length
                ? `${data.timingRules.length} timing ${data.timingRules.length === 1 ? "rule is" : "rules are"} configured. A matching logged intake starts its timer.`
                : "No timing rules are set."}
            </span>
            <Link href="/timing-rules" className={styles.emptyAction}>
              Timing rules <ArrowUpRight aria-hidden />
            </Link>
          </div>
        )}
      </IntakeShelf>
      {matching && (
        <div className={styles.matchHint}>
          <strong>active lock for this intake</strong>
          <button
            type="button"
            aria-controls={panelId}
            onClick={() => {
              if (!details.current) return;
              details.current.open = true;
              const row = details.current.querySelector<HTMLElement>(
                "[data-current-lock]",
              );
              row?.focus({ preventScroll: true });
              row?.scrollIntoView({ block: "nearest", behavior: "instant" });
            }}
          >
            <ChevronDown aria-hidden /> more
          </button>
        </div>
      )}
    </div>
  );
}
