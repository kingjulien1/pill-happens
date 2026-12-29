"use client";
import { useMemo, useState } from "react";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxField,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  customEvent,
  eventOptions,
  rankedOptions,
  type EventOption,
} from "./event-catalog";
import { EventMark, eventTone } from "./event-mark";
import type { JournalEvent } from "./event";
import s from "./events.module.css";

const categories = [...new Set(eventOptions.map((option) => option.category))];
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
  const [category, setCategory] = useState("");
  const ranked = useMemo(() => rankedOptions(events), [events]);
  const terms = (query ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const choices = ranked.filter(
    (option) =>
      (!category || option.category === category) &&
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
  return (
    <div className={s.picker} data-no-journal-references>
      <label className={s.browse}>
        Browse by category
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setQuery("");
          }}
        >
          <option value="">All categories</option>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <Combobox
        items={choices}
        filter={null}
        value={selected}
        itemToStringLabel={(item) => item.name}
        inputValue={query ?? selected.name}
        openOnInputClick
        onOpenChange={(open) =>
          setQuery((previous) => (open ? (previous ?? "") : null))
        }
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
