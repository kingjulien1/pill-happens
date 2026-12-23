"use client";

import { useMemo, type CSSProperties, type RefObject } from "react";
import { Check, LockKeyhole } from "lucide-react";
import { SelectionDialog } from "@/components/dialogs/selection-dialog";
import { MedicationIcon } from "@/features/medications/medication-icon";
import {
  getMedicationType,
  isMeteredMedicationType,
} from "@/features/medications/lib/medication-types";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
import { medicationChoices } from "@/features/timing-rules/calculation/medication-choices";
import {
  remainingSelectionLock,
  snapshotTimingIndex,
} from "@/features/timing-rules/calculation/selection-locks";
import {
  remainingText,
  useRuleClock,
} from "@/features/timing-rules/use-rule-clock";
import { useJournalState } from "@/providers/journal-provider";
import { formatDose, type Medication } from "@/lib/domain";
import {
  sortIntakeRoutesByUsage,
  type IntakeRoute,
} from "@/features/intakes/lib/intake-routes";
import styles from "./medication-picker.module.css";

import { getMedicationColor } from "@/features/medications/lib/medication-appearance";

type Index = ReturnType<typeof snapshotTimingIndex>;

/** Only the lock readout ticks. A future-dated log starts its window at Time
 * Taken, and the longest live deadline wins across medication, type and category. */
function LockCountdown({
  series,
}: {
  series: ReturnType<Index["forMedication"]>;
}) {
  const end = Math.max(0, ...series.map((s) => s.entries.at(-1)?.clears ?? 0));
  const now = useRuleClock(end, 0);
  const remaining = remainingSelectionLock(series, now);
  return remaining > 0 ? (
    <span
      className={styles.clock}
      aria-label={`Logging lock remaining ${remainingText(remaining)}`}
    >
      <LockKeyhole />
      {remainingText(remaining)}
    </span>
  ) : null;
}

export default function MedicationPicker({
  medications,
  value,
  route,
  open,
  onClose,
  onExited,
  trigger,
  onChoose,
  intakeRoutes,
  excludeId,
}: {
  medications: Medication[];
  value: string;
  route?: IntakeRoute;
  open: boolean;
  onClose: () => void;
  onExited: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  intakeRoutes: boolean;
  excludeId?: string;
  onChoose: (id: string, route?: IntakeRoute) => void;
}) {
  const { data } = useJournalState();
  const index = useMemo(
    () => data && snapshotTimingIndex(data, excludeId),
    [data, excludeId],
  );
  const entries = data?.intakes;
  const rows = useMemo(() => {
    const history = entries ?? [];
    return medicationChoices(medications, history).map((row) => {
      const med = row.medication;
      const categories = getMedicationCategories(med).map(
        (id) => intakeRoutes && id === "benzodiazepine" ? getMedicationCategory(id).label : getMedicationCategory(id).shortLabel,
      );
      const ranked = intakeRoutes
        ? sortIntakeRoutesByUsage(med.id, history).filter(
            (r) => r.value !== "unspecified",
          )
        : [];
      const shortcuts = ranked.slice(0, 4);
      // Keep the user's recorded route reachable when editing an uncommon entry.
      const selected =
        med.id === value && ranked.find((r) => r.value === route);
      if (selected && !shortcuts.includes(selected)) shortcuts[3] = selected;
      return {
        ...row,
        classification: [getMedicationType(med.form).label, ...categories].join(
          " · ",
        ),
        shortcuts,
      };
    });
  }, [medications, entries, intakeRoutes, value, route]);

  return (
    <SelectionDialog
      {...{ open, onClose, onExited, trigger }}
      title="Choose medication"
      description={
        intakeRoutes
          ? "Most logged first. Pick a route below a medication to use it for this entry."
          : "Select a medication from your library. Most logged appear first."
      }
    >
      {rows.map(
        ({ medication: m, count, classification, routes, shortcuts }) => {
          const current = m.id === value;
          const strength =
            formatDose(m.strengthMg) +
            " mg" +
            (isMeteredMedicationType(m.form) ? " / pump" : "");
          return (
            <div
              key={m.id}
              className={styles.card}
              data-current={current || undefined}
              style={
                { "--med": getMedicationColor(m.color).hex } as CSSProperties
              }
            >
              <button
                type="button"
                className={styles.choice}
                data-intake-medication-option={m.id}
                aria-pressed={current}
                onClick={() =>
                  onChoose(m.id, intakeRoutes ? routes[0]?.value : undefined)
                }
              >
                <span className={styles.mark}>
                  <MedicationIcon
                    icon={m.icon}
                    color={m.color}
                    rotation={m.iconRotation}
                    small
                    className="size-8 rounded-lg"
                  />
                  {current && <Check className={styles.check} aria-hidden />}
                </span>
                <strong className={styles.name}>{m.name}</strong>
                <span className={styles.strength}>{strength}</span>
                <span className={styles.classification} title={classification}>
                  {classification}
                </span>
                <span className={styles.status}>
                  {index && (
                    <LockCountdown series={index.forMedication(m.id, m.form)} />
                  )}
                  <span className={styles.count}>
                    {count} {count === 1 ? "log" : "logs"}
                  </span>
                </span>
              </button>
              {shortcuts.length > 0 && (
                <div
                  className={styles.routes}
                  role="group"
                  aria-label={`Intake routes for ${m.name}`}
                >
                  {shortcuts.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      aria-pressed={current && route === r.value}
                      onClick={() => onChoose(m.id, r.value)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        },
      )}
      {!rows.length && (
        <p className={styles.empty}>Your medication library is empty.</p>
      )}
    </SelectionDialog>
  );
}
