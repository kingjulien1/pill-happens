import { basisFor, benzoDayReview } from "@/features/comparisons/comparison";
import { intakeReviewScope } from "./intake-review-scope";
import { dayIntakes, dayKey, type Intake, type AppData } from "@/lib/domain";
import {
  medicationNotificationSnapshot,
  type SavedIntakeReview,
} from "@/features/notifications/lib/notification-change-preview";
import {
  activeSelectionLock,
  snapshotTimingIndex,
} from "@/features/timing-rules/calculation/selection-locks";
import {
  intakeRuleLabel,
  timingBadges,
  type TimingWindow,
  type TimingRule,
} from "@/features/timing-rules/timing-rules";

/** Exclude the selected entry before stacking, including when an edit moves between days. */
export function reviewEntries(
  dayEntries: readonly Intake[],
  medicationId: string,
  excludeId?: string,
  related?: readonly TimingWindow[],
  medicationIds?: ReadonlySet<string>,
) {
  const members = new Set(related?.map((window) => window.entry.id));
  return dayEntries
    .filter(
      (item) =>
        item.id !== excludeId &&
        (item.medicationId === medicationId || medicationIds?.has(item.medicationId) || members.has(item.id)),
    )
    .sort((a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt));
}

/** Freeze only the entries visible in this day's review. The subject always uses key "0". */
export function confirmedIntakeReview(
  data: AppData,
  entry: Intake,
  rule?: TimingRule,
  now = Date.now(),
) {
  const index = snapshotTimingIndex(data);
  const scope = intakeReviewScope(data, entry.medicationId);
  const related =
    rule && rule.scope !== "medication"
      ? index.series.get(rule.scope + ":" + rule.target)
      : undefined;
  const keys = new Map([[entry.medicationId, "0"]]);
  const day = dayKey(entry.takenAt, data.settings.timezone);
  const badges =
    related || data.timingRules?.length ? timingBadges(index, now) : undefined;
  const benzo = benzoDayReview(data, day, basisFor(entry, data.medications.find(m => m.id === entry.medicationId)), entry.quantity, entry.route, entry.id);
  const entries = (benzo?.entries ?? reviewEntries(
    dayIntakes(data, day),
    entry.medicationId,
    entry.id,
    scope ? undefined : related?.entries,
    scope?.members,
  )).map(
    ({
      id,
      medicationId,
      medicationName,
      quantity,
      strengthMg,
      medicationForm,
      route,
      takenAt,
    }) => {
      if (!keys.has(medicationId)) keys.set(medicationId, String(keys.size));
      return {
        lockedUntil: badges?.get(id)?.clears,
        medicationId: keys.get(medicationId)!,
        medicationName,
        quantity,
        strengthMg,
        medicationForm,
        route,
        takenAt,
      };
    },
  );
  const review: SavedIntakeReview = {
    entries,
    shared: !!benzo || !!scope || !!related,
    ...(benzo && {benzo:benzo.receipt}),
    medications: data.medications
      .filter((m) => keys.has(m.id))
      .map((m) => ({
        ...medicationNotificationSnapshot(m),
        id: keys.get(m.id)!,
      })),
  };
  const applicable = index.forEntry(entry);
  // A backdated save still has a receipt for its own window, even if it has cleared.
  // Never attribute another intake’s active lock to an unrelated historical dose.
  const ownWindow = applicable
    .flatMap(
      (series) =>
        series.entries.find((window) => window.entry.id === entry.id) ?? [],
    )
    .reduce<TimingWindow | undefined>(
      (latest, window) =>
        !latest || window.clears > latest.clears ? window : latest,
      undefined,
    );
  const live = badges?.has(entry.id)
    ? activeSelectionLock(applicable, now)
    : undefined;
  const lock =
    live ??
    (ownWindow && ownWindow.clears > ownWindow.at
      ? { rule: ownWindow.rule, deadline: ownWindow.clears }
      : undefined);
  return {
    review,
    lockedUntil: lock?.deadline,
    lockLabel: lock && intakeRuleLabel(lock.rule, data.medications),
  };
}
