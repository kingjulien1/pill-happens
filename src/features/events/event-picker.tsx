"use client";
import { useMemo, useRef, useState } from "react";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxField,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { customEvent, rankedOptions, type EventOption } from "./event-catalog";
import { EventMark, eventTone } from "./event-mark";
import type { JournalEvent } from "./event";
import s from "./events.module.css";

export function EventPicker({
  selected,
  events,
  onSelect,
}: {
  selected: EventOption;
  events: readonly JournalEvent[];
  onSelect: (option: EventOption, customTitle?: string) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const ranked = useMemo(() => rankedOptions(events), [events]);
  const terms = (query ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const choices = ranked.filter((option) =>
    terms.every((term) =>
      [option.name, option.category, option.search]
        .join(" ")
        .toLowerCase()
        .includes(term),
    ),
  );
  const create =
    terms.length > 0 &&
    !choices.some(
      (option) => option.name.toLowerCase() === query!.trim().toLowerCase(),
    );
  // Give a new named event a distinct option identity even when "Custom event" is already selected.
  const customChoice = create
    ? { ...customEvent, name: "Use “" + query!.trim() + "”" }
    : null;
  if (customChoice) {
    const generic = choices.indexOf(customEvent);
    if (generic >= 0) choices.splice(generic, 1);
    choices.push(customChoice);
  }
  if (!terms.length && selected.id !== "custom") {
    const index = choices.findIndex((item) => item.id === selected.id);
    if (index >= 0) choices.splice(index, 1);
    choices.unshift(selected);
  }
  return (
    <div ref={field} className={s.picker} data-no-journal-references>
      <Combobox
        items={choices}
        filter={null}
        value={selected}
        itemToStringLabel={(item) => item.name}
        inputValue={query ?? selected.name}
        openOnInputClick
        onOpenChange={(open) => {
          setQuery((previous) => (open ? (previous ?? "") : null));
          if (open) field.current?.scrollIntoView({ block: "start" });
        }}
        onInputValueChange={(value, { reason }) => {
          if (reason === "input-change" || reason === "clear-press")
            setQuery(value);
        }}
        onValueChange={(option) => {
          if (option)
            onSelect(
              option,
              option === customChoice ? query?.trim().slice(0, 120) : undefined,
            );
          setQuery(null);
        }}
      >
        <ComboboxField
          leading={
            <span className={s.selectedMark} style={eventTone(selected)}>
              <EventMark option={selected} size={19} />
            </span>
          }
          trailing={
            query === null && (
              <small className={s.selectedMeta}>{selected.category}</small>
            )
          }
          className={s.pickerInput}
          label="Browse event types"
          aria-label="Search event types"
          autoComplete="off"
          maxLength={120}
          placeholder="Search events, feelings or activities"
        >
          <ComboboxEmpty className="p-3 text-sm">
            No events match this search.
          </ComboboxEmpty>
          <ComboboxList>
            {(option: EventOption) => (
              <ComboboxItem key={option.id} value={option}>
                <span className={s.choice} style={eventTone(option)}>
                  <i>
                    <EventMark option={option} size={19} />
                  </i>
                  <span>
                    <strong>{option.name}</strong>
                    <small>{option.category}</small>
                  </span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxField>
      </Combobox>
    </div>
  );
}
