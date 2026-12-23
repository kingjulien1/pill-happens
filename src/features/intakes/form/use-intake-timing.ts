"use client";

import { useEffect, useState } from "react";
import { usePersistentDraft } from "@/providers/journal-drafts";
import { dayKey } from "@/lib/domain";
import type { IntakeFormDraft } from "../lib/intake-form-draft";
import {
  hasEditedIntakeTiming,
  INTAKE_TIMING_KEY,
  isIntakeTimingPreference,
  pinnedIntakeTiming,
  originalIntakeTiming,
  withIntakeTiming,
  type IntakeTimingPreference,
} from "../lib/intake-timing";

/** Resolve the effective timestamp across both dialogs. Automatic mode follows
 * the live clock for today's new intake. Edits and historical entries preserve
 * their original time until explicitly reset; a shared pin can span entries.
 */
export function useIntakeTiming({
  draft,
  hasDraft,
  editing,
  initialDay,
  timezone,
  now,
  savedTimestamp,
  rememberTiming,
  startWithLiveClock = false,
}: {
  draft: IntakeFormDraft;
  hasDraft: boolean;
  editing: boolean;
  initialDay?: string;
  timezone: string;
  now: Date;
  savedTimestamp?: string;
  rememberTiming?: (value: IntakeTimingPreference) => void;
  startWithLiveClock?: boolean;
}) {
  const shared = usePersistentDraft<IntakeTimingPreference>(
    INTAKE_TIMING_KEY,
    () => ({ mode: "automatic" }),
    isIntakeTimingPreference,
  );
  const [resetAt, setResetAt] = useState<Date | null>(() =>
    startWithLiveClock ? new Date() : null,
  );
  const [restoredPin, setRestoredPin] = useState(
    () => shared.restored && shared.value.mode === "pinned",
  );
  const [editingAt, setEditingAt] = useState<Date | null>(null);
  const migration =
    !startWithLiveClock &&
    !draft.clockMode &&
    !shared.hasDraft &&
    hasDraft &&
    hasEditedIntakeTiming(draft);
  const preference: IntakeTimingPreference = startWithLiveClock
    ? { mode: "automatic" }
    : draft.clockMode === "automatic" ? { mode: "automatic" }
    : draft.clockMode === "pinned" || migration
      ? pinnedIntakeTiming(draft)
      : shared.value;
  const setSharedTiming = shared.setValue;
  useEffect(() => {
    if (migration) setSharedTiming(pinnedIntakeTiming(draft));
  }, [migration, draft, setSharedTiming]);

  const clock = editingAt ?? (resetAt && resetAt > now ? resetAt : now);
  const followClock =
    resetAt !== null ||
    (!editing && (!initialDay || initialDay === dayKey(clock, timezone)));
  const source =
    shared.hasDraft &&
    preference.mode === "automatic" &&
    hasEditedIntakeTiming(draft)
      ? originalIntakeTiming(draft, savedTimestamp)
      : draft;
  const effectiveDraft = withIntakeTiming(
    source,
    preference,
    timezone,
    clock,
    followClock,
  );

  function setTiming(value: IntakeTimingPreference) {
    shared.setValue(value);
    rememberTiming?.(value);
  }
  return {
    draft: effectiveDraft,
    followsClock: followClock && preference.mode === "automatic" && editingAt === null,
    pinned: preference.mode === "pinned",
    // Refreshing the clock can also change an edit (or a historical form) for this visit.
    followingCurrentTime:
      resetAt !== null &&
      (editing ||
        Boolean(initialDay && initialDay !== dayKey(clock, timezone))),
    status: shared.status,
    restored: restoredPin,
    pin: (takenAt: string) =>
      setTiming(
        pinnedIntakeTiming({ ...effectiveDraft, takenAt, timezone }),
      ),
    fixTime: () => {
      // Capture the displayed historical time or the live instant at activation.
      const fixed = withIntakeTiming(
        effectiveDraft,
        { mode: "automatic" },
        timezone,
        new Date(),
        preference.mode === "pinned" || followClock,
      );
      setTiming(pinnedIntakeTiming(fixed));
      setRestoredPin(false);
    },
    reset: (target: "clock" | "form" = "clock") => {
      // Keep an automatic marker so old per-entry timing cannot resurrect a pin.
      if (!startWithLiveClock) setTiming({ mode: "automatic" });
      setRestoredPin(false);
      setResetAt(target === "clock" ? new Date() : null);
      setEditingAt(null);
    },
    editingChanged: (focused: boolean) => setEditingAt(focused ? clock : null),
  };
}
