"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, Shuffle, SmilePlus, Sparkles, X } from "lucide-react";
import { DailyMoodIcon } from "@/components/daily-mood-icon";
import { Input } from "@/components/ui/input";
import {
  DAILY_MOODS,
  DAILY_MOOD_CHOICES,
  matchesDailyMood,
  rankDailyMoods,
  type DailyCheckIn,
  type DailyMood,
} from "@/lib/daily-check-in";
import { EveningReflectionPanel } from "./evening-reflection-panel";
import styles from "./daily-mood-picker.module.css";

const visibleMoodIds = new Set<DailyMood>(
  DAILY_MOOD_CHOICES.map((mood) => mood.value),
);

/** Saved selections stay reviewable even when an older label leaves the active library. */
export function DailyMoodPicker({
  value,
  onChange,
  checkIns,
  seed,
  disabled = false,
  cachedUsage,
}: {
  value: readonly DailyMood[];
  onChange: (value: DailyMood[]) => void;
  checkIns?: readonly Pick<DailyCheckIn, "moods">[];
  seed: string;
  disabled?: boolean;
  cachedUsage?: Readonly<Record<string, number>>;
}) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [mix, setMix] = useState(0);
  const [query, setQuery] = useState("");
  const ranked = useMemo(
    () =>
      rankDailyMoods(checkIns, `${seed}:${mix}`, cachedUsage).slice().reverse(),
    [checkIns, seed, mix, cachedUsage],
  );
  const available = ranked.filter(
    (mood) => visibleMoodIds.has(mood.value) || value.includes(mood.value),
  );
  const results = available.filter((mood) => matchesDailyMood(mood, query));
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0;
  }, [query, mix]);
  const toggle = (mood: DailyMood) => {
    if (disabled) return;
    if (value.includes(mood)) onChange(value.filter((entry) => entry !== mood));
    else onChange([...value, mood]);
  };

  return (
    <EveningReflectionPanel
      kind="feelings"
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
          onClick={() => setMix((current) => current + 1)}
          aria-label="Shuffle feelings with equal usage"
          title="Shuffle feelings used equally often."
          data-mood-shuffle
        >
          <Shuffle size={19} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <p id={`${id}-results-status`} className="sr-only" role="status">
        {results.length} {results.length === 1 ? "feeling" : "feelings"}{" "}
        available. Choose any that fit.
      </p>
      <div
        ref={viewport}
        id={`${id}-results`}
        className={styles.viewport}
        role="group"
        aria-label="Choose feelings that fit your day"
        aria-describedby={`${id}-results-status`}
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
      <section className={styles.selection} aria-labelledby={`${id}-picked`}>
        <h4 id={`${id}-picked`}>Selected feelings</h4>
        {value.length ? (
          <div className={styles.chips}>
            {value.map((selected) => {
              const mood = DAILY_MOODS.find(
                (entry) => entry.value === selected,
              );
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
          <span className={styles.selectionHint}>
            Your picks stay here, even while you search.
          </span>
        )}
      </section>
    </EveningReflectionPanel>
  );
}
