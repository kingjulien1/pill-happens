"use client";

import {
  ArrowUpRight,
  ChevronDown,
  LockKeyhole,
  LockKeyholeOpen,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { formatDose, type AppData } from "@/lib/domain";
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
import { IntakeShelfFace, shelfTimestamp } from "./intake-shelf-face";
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
  medicationId,
}: {
  data: AppData;
  entryId?: string;
  medicationId?: string;
  schedule: ReturnType<typeof useActiveIntakeLocks>;
}) {
  const { active, now } = schedule;
  const details = useRef<HTMLDetailsElement>(null);
  const panelId = useId();
  const { openDialog } = useJournalWorkspace();
  const matching = active.find(({ entry }) => entry.id === entryId);
  const applicable = medicationId
    ? snapshotTimingIndex(data).forMedication(medicationId)
    : [];
  const featured =
    matching ??
    active.find(({ rule }) =>
      applicable.some((series) => series.rule.id === rule.id),
    ) ??
    active[0];
  const stamp = (value: number) =>
    shelfTimestamp(value, data.settings.timezone, now);
  const ruleLabel = (rule: (typeof active)[number]["rule"]) =>
    intakeRuleLabel(rule, data.medications);
  const rows = active.map(({ rule, entry, at, clears }) => {
    const current = entry.id === entryId;
    const unit = getMedicationType(entry.medicationForm);
    return (
      <li
        key={rule.id}
        className={styles.lockRow}
        data-current-lock={current || undefined}
        tabIndex={-1}
      >
        <div className={styles.lockHeadline}>
          <div className={styles.lockIdentity}>
            <strong title={entry.medicationName}>{entry.medicationName}</strong>
            <span aria-hidden>·</span>
            <span title={ruleLabel(rule)}>
              {rule.scope === "medication"
                ? timingScopes[rule.scope]
                : ruleLabel(rule)}
            </span>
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
      <details
        ref={details}
        className={styles.shelf}
        data-intake-active-locks={active.length}
        data-matching-lock={matching ? "" : undefined}
      >
        <summary className={styles.toggle}>
          <IntakeShelfFace
            Icon={featured ? LockKeyhole : LockKeyholeOpen}
            label="Active Locks"
            countLabel={active.length + " active"}
            subject={featured?.entry.medicationName ?? "No active locks"}
            detail={
              featured && (
                <span className={styles.clearTime}>
                  Clears {stamp(featured.clears)}
                </span>
              )
            }
          />
        </summary>
        <div id={panelId} className={styles.panel}>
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
        </div>
      </details>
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
