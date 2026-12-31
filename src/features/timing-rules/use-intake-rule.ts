"use client";

import { snapshotTimingIndex } from "@/features/timing-rules/calculation/selection-locks";

import { useMemo, useState } from "react";
import type { AppData, Intake } from "@/lib/domain";
import { journalRouteBasis, type ComparisonBasis } from "@/features/comparisons/comparison";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import {
  assessTiming,
  latestWindow,
  sameIntakeTiming,
  timingConflictsAcknowledged,
} from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";

export function useIntakeRule(
  data: AppData,
  medicationId: string,
  form: MedicationType | undefined,
  original: Intake | undefined,
  timestamp: string,
  followsClock: boolean,
  now: Date | null,
  quantity: number,
  basis: ComparisonBasis,
  estimate: {low:number; high:number} | null,
  route?: string,
) {
  const index = useMemo(
    () => snapshotTimingIndex(data, original?.id),
    [data, original?.id],
  );
  const applicable = index.forMedication(medicationId, form, basis);
  let until = 0;
  for (const series of applicable) {
    until = Math.max(until, latestWindow(series)?.clears ?? 0);
  }
  const clock = useRuleClock(until, now?.getTime() ?? 0);
  const proposed = followsClock ? clock : Date.parse(timestamp);
  const check = assessTiming(applicable, proposed, quantity, estimate);
  const unchanged = sameIntakeTiming(original, medicationId, proposed) && (!applicable.some(s => s.rule.diazepamThresholdMg) || (quantity === original?.quantity && journalRouteBasis(route) === journalRouteBasis(original?.route)));
  const prior = check.prior;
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
    preview: check.preview,
    projection: check.projection,
    proposed,
    prior,
    clock,
    blocked,
    unlocked,
    acknowledged: unlocked ? approval?.conflicts : undefined,
    unlock: () => setApproval({ context, conflicts: check.conflicts }),
    resetOverride: () => setApproval(null),
  };
}
