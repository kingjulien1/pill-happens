"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { ChevronsUpDown, Pill } from "lucide-react";
import { formatDose, type Intake, type Medication } from "@/lib/domain";
import { isMeteredMedicationType } from "@/features/medications/lib/medication-types";

const Picker = dynamic(() => import("./medication-picker"), { ssr: false });

/** Load library groups, draft counts and lock details when the library opens. */
export function MedicationSelect({
  medications,
  value,
  fallbackIntake,
  fallbackLabel,
  onValueChange,
  id = "intake-medication",
  disabled = false,
}: {
  medications: Medication[];
  value: string;
  fallbackIntake?: Intake;
  fallbackLabel?: string;
  id?: string;
  disabled?: boolean;
  onValueChange: (value: string) => void;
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
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-200/10 text-indigo-200">
          <Pill size={16} aria-hidden />
        </span>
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
          }}
          onClose={() => setOpen(false)}
          onExited={() => setMounted(false)}
          onChoose={(id) => {
            onValueChange(id);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
