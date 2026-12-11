"use client";

import { useId, useMemo, useLayoutEffect, useRef, useState } from "react";
import { Search, Shuffle, SmilePlus, Sparkles, Tickets, X } from "lucide-react";
import { DailyMoodIcon } from "./daily-mood-icon";
import { Input } from "@/components/ui/input";
import {
  dailyMoodById,
  DAILY_MOOD_CHOICES,
  dailyMoodMatcher,
  shuffleDailyMoods,
  type DailyMood,
} from "./lib/daily-check-in";
import { EveningReflectionPanel } from "./evening-reflection-panel";
import styles from "./daily-mood-picker.module.css";

const visibleMoodIds = new Set<DailyMood>(
  DAILY_MOOD_CHOICES.map((mood) => mood.value),
);

function FeelingsHeader({
  id,
  title,
  count,
}: {
  id: string;
  title: string;
  count: string;
}) {
  return (
    <div className={styles.libraryHeader}>
      <h4 id={id}>{title}</h4>
      <span id={`${id}-count`} role="status">
        {count}
      </span>
    </div>
  );
}

/** Saved selections stay reviewable even when an older label leaves the active library. */
export function DailyMoodPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: readonly DailyMood[];
  onChange: (value: DailyMood[]) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(() => shuffleDailyMoods());
  const [query, setQuery] = useState("");
  const available = useMemo(() => order.filter(
    (mood) => visibleMoodIds.has(mood.value) || value.includes(mood.value),
  ), [order, value]);
  const results = useMemo(() => query.trim()
    ? available.filter(dailyMoodMatcher(query)) : available, [available, query]);
  const resultLabel = query.trim()
    ? results.length === 1 ? "match" : "matches"
    : "available";
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0;
  }, [query, order]);
  const toggle = (mood: DailyMood) => {
    if (disabled) return;
    if (value.includes(mood)) onChange(value.filter((entry) => entry !== mood));
    else onChange([...value, mood]);
  };

  return (
    <EveningReflectionPanel
      headingId={`${id}-heading`}
      title="Today Felt Like"
      description="Search or browse for the feelings that stayed with you. Tap each one to add it, or tap it again to remove it. Calm and furious can share a day."
      icon={<SmilePlus size={16} strokeWidth={2.1} aria-hidden="true" />}
      detail={
        <>
          <strong>
            {value.length}/{available.length}
          </strong>{" "}
          feelings picked
        </>
      }
    >
      <FeelingsHeader
        id={`${id}-browse`}
        title="Browse feelings"
        count={`${results.length} ${resultLabel}`}
      />
      <div className={styles.searchRow}>
        <div className={styles.search}>
          <Search size={17} strokeWidth={2} aria-hidden="true" />
          <Input
            id={`${id}-search`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a feeling…"
            aria-label="Find a mood"
            aria-controls={`${id}-results`}
            disabled={disabled}
            autoComplete="off"
            className={styles.searchInput}
          />
          {query && (
            <button
              type="button"
              className={styles.clearSearch}
              aria-label="Clear mood search"
              disabled={disabled}
              onClick={() => setQuery("")}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="button"
          className={styles.shuffle}
          disabled={disabled}
          onClick={() => setOrder(shuffleDailyMoods())}
          aria-label="Shuffle feelings"
          title="Shuffle feelings"
          data-mood-shuffle
        >
          <Shuffle size={19} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <div
        ref={viewport}
        id={`${id}-results`}
        className={styles.viewport}
        role="group"
        aria-labelledby={`${id}-browse`}
        aria-describedby={`${id}-browse-count`}
        data-mood-viewport
        tabIndex={disabled ? -1 : 0}
      >
        {results.length ? (
          <div className={styles.grid}>
            {results.map((mood) => {
              const selected = value.includes(mood.value);
              return (
                <button
                  key={mood.value}
                  type="button"
                  className={styles.mood}
                  data-mood-family={mood.family}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => toggle(mood.value)}
                  title={mood.label}
                  data-mood-value={mood.value}
                >
                  <DailyMoodIcon mood={mood.value} />
                  <span>{mood.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>
            <Sparkles size={26} strokeWidth={1.7} aria-hidden="true" />
            <span>No exact feeling? Try a different word.</span>
            <button
              type="button"
              onClick={() => {
                setQuery("");
              }}
              disabled={disabled}
            >
              Show All Feelings
            </button>
          </div>
        )}
      </div>
      <FeelingsHeader
        id={`${id}-picked`}
        title="Selected feelings"
        count={`${value.length} picked`}
      />
      <section className={styles.selection} aria-labelledby={`${id}-picked`}>
        {value.length ? (
          <div className={styles.chips}>
            {value.map((selected) => {
              const mood = dailyMoodById(selected);
              return mood ? (
                <button
                  key={selected}
                  type="button"
                  className={`${styles.mood} ${styles.pick}`}
                  data-mood-family={mood.family}
                  onClick={() => toggle(selected)}
                  disabled={disabled}
                  aria-label={`Remove ${mood.label}`}
                >
                  <DailyMoodIcon mood={selected} />
                  <span>{mood.label}</span>
                  <X size={10} aria-hidden="true" />
                </button>
              ) : null;
            })}
          </div>
        ) : (
          <div className={styles.emptySelection}>
            <Tickets size={34} strokeWidth={1.6} aria-hidden="true" />
            <h5>No feelings on the guest list</h5>
            <p>
              Pick a feeling above to add it here. Your picks stay together while
              you search or shuffle. Tap one here to remove it.
            </p>
          </div>
        )}
      </section>
    </EveningReflectionPanel>
  );
}
