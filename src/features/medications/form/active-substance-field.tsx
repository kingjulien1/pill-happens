"use client";

import { useMemo, useState } from "react";
import {
  Combobox,
  ComboboxField,
  ComboboxItem,
  ComboboxList,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import { nameKey, type Substance } from "@/features/substances/library";
import type { Medication } from "@/lib/domain";

export function ActiveSubstanceField({
  id,
  value,
  onChange,
  records,
  medications,
  className,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  records?: Substance[];
  medications?: Medication[];
  className: string;
  disabled: boolean;
}) {
  const [filtering, setFiltering] = useState(false);
  const known = useMemo(() => {
    const names = new Map<string, string>();
    for (const record of records ?? [])
      for (const alias of [record.name, ...record.aliases])
        names.set(nameKey(alias), record.name);
    for (const m of medications ?? [])
      for (const part of m.activeIngredient?.split(/[+/;]/) ?? []) {
        if (part.trim() && !names.has(nameKey(part)))
          names.set(nameKey(part), part.trim());
      }
    return names;
  }, [records, medications]);
  const start =
    Math.max(
      value.lastIndexOf("/"),
      value.lastIndexOf(";"),
      value.lastIndexOf("+"),
    ) + 1;
  const prefix = start ? value.slice(0, start).trimEnd() + " " : "";
  const typed = value.slice(start).trim();
  const key = nameKey(typed);
  const create = typed && !known.has(key) ? typed : "";
  const options = [
    ...new Set(
      [...known]
        .filter(([alias]) => !filtering || alias.includes(key))
        .map(([, name]) => name),
    ),
  ].sort((a, b) => a.localeCompare(b));
  if (create) options.push(create);
  return (
    <Combobox
      items={options}
      filter={null}
      value={known.get(key) ?? (typed || null)}
      inputValue={value}
      openOnInputClick
      autoHighlight={false}
      disabled={disabled}
      onInputValueChange={(next, { reason }) => {
        if (reason === "input-change" || reason === "clear-press") {
          setFiltering(true);
          onChange(next);
        }
      }}
      onOpenChange={(open) => {
        if (!open) setFiltering(false);
      }}
      onValueChange={(item) => {
        if (item) onChange(prefix + item);
      }}
    >
      <ComboboxField
        id={id}
        name="activeIngredient"
        label="Browse active substances"
        className={className}
        maxLength={160}
        autoComplete="off"
        spellCheck={false}
        placeholder="e.g. Diazepam"
      >
        <ComboboxEmpty className="px-3 py-2 text-muted-foreground">
          Type a substance to add it.
        </ComboboxEmpty>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name === create ? `Add “${name}”` : name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxField>
    </Combobox>
  );
}
