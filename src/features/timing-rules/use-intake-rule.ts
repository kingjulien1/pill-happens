"use client";

import { useMemo, useState } from "react";
import type { AppData, Intake } from "@/lib/domain";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import {
  assessTiming,
  latestWindow,
  sameIntakeTiming,
  timingConflictsAcknowledged,
  timingIndex,
  type TimingRule,
} from "./timing-rules";
import { useRuleClock } from "./timing-status";

export function useIntakeRule(
  data: AppData,
  medicationId: string,
  form: MedicationType | undefined,
  original: Intake | undefined,
  timestamp: string,
  followsClock: boolean,
  now: Date | null,
) {
  const index = useMemo(
    () => timingIndex(data, original?.id),
    [data, original?.id],
  );
  const applicable = index.forMedication(medicationId, form);
  let longest: TimingRule | undefined;
  let until = 0;
  for (const series of applicable) {
    if (!longest || series.rule.minutes > longest.minutes)
      longest = series.rule;
    until = Math.max(until, latestWindow(series)?.clears ?? 0);
  }
  const originalAt = original ? Date.parse(original.takenAt) : NaN;
  const ownWindow =
    original?.medicationId === medicationId && longest
      ? {
          entry: original,
          at: originalAt,
          rule: longest,
          clears: originalAt + longest.minutes * 60_000,
        }
      : undefined;
  const clock = useRuleClock(
    Math.max(until, ownWindow?.clears ?? 0),
    now?.getTime() ?? 0,
  );
  const proposed = followsClock ? clock : Date.parse(timestamp);
  const check = assessTiming(applicable, proposed);
  const unchanged = sameIntakeTiming(original, medicationId, proposed);
  const prior = check.prior ?? (unchanged ? ownWindow : undefined);
  const governing = check.next?.rule ?? prior?.rule ?? longest;
  const blocked = !unchanged && check.blocked;
  const context = JSON.stringify([
    original?.id,
    medicationId,
    followsClock ? "live" : timestamp,
  ]);
  const [approval, setApproval] = useState<{
    context: string;
    conflicts: string[];
  } | null>(null);
  const unlocked =
    blocked &&
    approval?.context === context &&
    timingConflictsAcknowledged(check.conflicts, approval.conflicts);
  if (approval && !unlocked) setApproval(null);
  return {
    applicable,
    governing,
    prior,
    clock,
    blocked,
    unlocked,
    beforeNext: Boolean(check.next),
    acknowledged: unlocked ? approval?.conflicts : undefined,
    unlock: () => setApproval({ context, conflicts: check.conflicts }),
    resetOverride: () => setApproval(null),
    ownAnchor: !!original && prior?.entry.id === original.id,
  };
}
