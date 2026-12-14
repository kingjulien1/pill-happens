"use client";

import { useMemo, useState, type RefObject } from "react";
import { Check, ChevronRight, LockKeyhole, Search } from "lucide-react";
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
  INTAKE_ROUTES,
  type IntakeRoute,
} from "@/features/intakes/lib/intake-routes";
import styles from "./medication-picker.module.css";

const routeNames = new Map(
  INTAKE_ROUTES.map((route) => [route.value, route.label]),
);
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
  const [query, setQuery] = useState("");
  const index = useMemo(
    () => data && snapshotTimingIndex(data, excludeId),
    [data, excludeId],
  );
  const entries = data?.intakes;
  const rows = useMemo(
    () =>
      medicationChoices(medications, entries ?? []).map((row) => {
        const m = row.medication;
        const type = getMedicationType(m.form).label;
        const categories = getMedicationCategories(m).map(
          (id) => getMedicationCategory(id).shortLabel,
        );
        const strength =
          formatDose(m.strengthMg) +
          " mg" +
          (isMeteredMedicationType(m.form) ? " / pump" : "");
        const detail = [strength, type, m.activeIngredient, ...categories]
          .filter(Boolean)
          .join(" · ");
        return {
          ...row,
          detail,
          search: (m.name + " " + detail).toLocaleLowerCase(),
        };
      }),
    [medications, entries],
  );
  const visible = rows.filter((row) =>
    row.search.includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <SelectionDialog
      {...{ open, onClose, onExited, trigger }}
      title="Choose medication"
      description={
        intakeRoutes
          ? "Pick a medication, or select a route from its logged history."
          : "Search your library and select a medication."
      }
      controls={
        <label className={styles.search}>
          <Search aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search medications"
            placeholder="Search name, strength or type"
          />
          <span aria-live="polite" aria-label={`${visible.length} medications`}>
            {visible.length}
          </span>
        </label>
      }
    >
      {visible.map(({ medication: m, count, detail, routes }) => {
        const current = m.id === value;
        const shortcuts = intakeRoutes ? routes : [];
        const preferred = shortcuts[0]?.value;
        return (
          <div
            key={m.id}
            className={styles.card}
            data-current={current || undefined}
          >
            <button
              type="button"
              className={styles.choice}
              data-intake-medication-option={m.id}
              aria-label={`Select ${m.name}, ${detail}${preferred ? ", " + routeNames.get(preferred) : ""}`}
              onClick={() => onChoose(m.id, preferred)}
            >
              <MedicationIcon
                icon={m.icon}
                color={m.color}
                rotation={m.iconRotation}
                className="size-9 shrink-0 rounded-xl"
              />
              <span className={styles.copy}>
                <strong>{m.name}</strong>
                <small>{detail}</small>
                <span className={styles.meta}>
                  {count} {count === 1 ? "log" : "logs"}
                  {preferred && <> · {routeNames.get(preferred)}</>}
                </span>
              </span>
              {index && (
                <LockCountdown series={index.forMedication(m.id, m.form)} />
              )}
              {current ? (
                <Check
                  className={styles.check}
                  aria-label="Currently selected"
                />
              ) : (
                <ChevronRight className={styles.arrow} aria-hidden />
              )}
            </button>
            {shortcuts.length > 1 && (
              <div
                className={styles.routes}
                role="group"
                aria-label={`Recorded routes for ${m.name}`}
              >
                {shortcuts.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    aria-pressed={current && route === r.value}
                    onClick={() => onChoose(m.id, r.value)}
                  >
                    {routeNames.get(r.value)} <span>· {r.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {!visible.length && (
        <p className={styles.empty}>
          No matching medications. Try a shorter name or strength.
        </p>
      )}
    </SelectionDialog>
  );
}
