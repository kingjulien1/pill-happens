"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { MedicationIcon } from "@/features/medications/medication-icon";
import { formatDose, type Intake, type Medication } from "@/lib/domain";
import { isMeteredMedicationType } from "@/features/medications/lib/medication-types";
import type { IntakeRoute } from "@/features/intakes/lib/intake-routes";

const Picker = dynamic(() => import("./medication-picker"), { ssr: false });

/** The trigger only needs the selected record. History, search and route
 * ranking belong to the dialog and initialize on its first opening. */
export function MedicationSelect({
  medications,
  value,
  fallbackIntake,
  fallbackLabel,
  onValueChange,
  id = "intake-medication",
  disabled = false,
  intakeRoutes = true,
  excludeId,
  route,
}: {
  medications: Medication[];
  value: string;
  fallbackIntake?: Intake;
  fallbackLabel?: string;
  id?: string;
  disabled?: boolean;
  intakeRoutes?: boolean;
  excludeId?: string;
  route?: IntakeRoute;
  onValueChange: (value: string, route?: IntakeRoute) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const selected = medications.find((m) => m.id === value);
  return (
    <>
      <button
        type="button"
        ref={trigger}
        id={id}
        disabled={disabled || !medications.length}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-compact-choice-trigger
        data-slot="select-trigger"
        className="flex h-10 w-full items-center gap-2 rounded-xl border border-input px-3 text-left text-sm focus-visible:outline-2 disabled:opacity-50"
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        {selected && (
          <MedicationIcon
            icon={selected.icon}
            color={selected.color}
            rotation={selected.iconRotation}
            small
            className="size-6 shrink-0 rounded-md"
          />
        )}
        <span className="min-w-0 truncate">
          {selected?.name ??
            fallbackIntake?.medicationName ??
            fallbackLabel ??
            "Choose medication"}
        </span>
        {(selected || fallbackIntake) && (
          <span className="shrink-0 text-xs" data-intake-medication-strength>
            · {formatDose((selected ?? fallbackIntake)!.strengthMg)} mg
            {isMeteredMedicationType(selected?.form) ? " / pump" : ""}
          </span>
        )}
        <ChevronsUpDown
          aria-hidden
          className="ml-auto size-4 shrink-0 opacity-60"
        />
      </button>
      {mounted && (
        <Picker
          {...{
            medications,
            value,
            open,
            trigger,
            intakeRoutes,
            excludeId,
            route,
          }}
          onClose={() => setOpen(false)}
          onExited={() => setMounted(false)}
          onChoose={(id, choice) => {
            onValueChange(id, choice);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
