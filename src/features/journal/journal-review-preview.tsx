"use client";

import { useMemo, useState } from "react";
import { BookOpen, Check, ChevronDown, Heading, Pilcrow } from "lucide-react";
import {
  composeJournalReview,
  journalReviewChanges,
} from "./lib/journal-enhancement";
import styles from "./journal-review-panel.module.css";

export type ReviewSuggestion = {
  markdown: string;
  summary: string;
  source: string;
  sourceHash: string;
};

export default function JournalReviewPreview({
  day,
  suggestion,
  disabled,
  onApply,
  onKeep,
}: {
  day: string;
  suggestion: ReviewSuggestion;
  disabled: boolean;
  onApply: (next: string) => void;
  onKeep: () => void;
}) {
  const changes = useMemo(
    () => journalReviewChanges(day, suggestion.source, suggestion.markdown),
    [day, suggestion],
  );
  const all = () => new Set(changes.map((_, index) => index));
  const [selected, setSelected] = useState(all);
  const proposed = useMemo(
    () => composeJournalReview(suggestion.source, changes, selected),
    [suggestion.source, changes, selected],
  );
  function toggle(index: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }
  return (
    <div className={styles.preview}>
      {changes.length ? (
        <>
          <div className={styles.selection}>
            <span aria-live="polite">
              <strong>{selected.size}</strong> of {changes.length} selected
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                setSelected(
                  selected.size === changes.length ? new Set() : all(),
                )
              }
            >
              {selected.size === changes.length
                ? "Clear selection"
                : "Select all"}
            </button>
          </div>
          <div className={styles.changes}>
            {changes.map((change, index) => {
              const Icon = change.label === "Page heading" ? Heading : Pilcrow;
              return (
                <div
                  key={index}
                  className={styles.change}
                  data-selected={selected.has(index)}
                >
                  <label className={styles.pick}>
                    <input
                      type="checkbox"
                      checked={selected.has(index)}
                      disabled={disabled}
                      aria-label={"Include " + change.label}
                      onChange={() => toggle(index)}
                    />
                  </label>
                  <details className={styles.comparison}>
                    <summary>
                      <span>
                        <Icon aria-hidden />
                        {change.label}
                      </span>
                      <ChevronDown aria-hidden />
                      <small>
                        {(change.after || change.before)
                          .trim()
                          .replace(/^#+\s+/u, "")}
                      </small>
                    </summary>
                    <div className={styles.versions}>
                      <div>
                        <small>Original</small>
                        <p>{change.before.trim() || "No previous wording"}</p>
                      </div>
                      <div>
                        <small>Suggested</small>
                        <p>{change.after.trim() || "Remove this text"}</p>
                      </div>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
          {proposed === undefined ? (
            <p role="alert">
              This selection exceeds the page length limit. Choose fewer edits.
            </p>
          ) : (
            <details className={styles.pagePreview}>
              <summary>
                <BookOpen aria-hidden /> Preview selected edits{" "}
                <ChevronDown aria-hidden />
              </summary>
              <div
                className={styles.paper}
                role="region"
                aria-label="Page preview"
                tabIndex={0}
              >
                <p>{proposed}</p>
              </div>
            </details>
          )}
        </>
      ) : (
        <p>Your page already matches the suggestion.</p>
      )}
      <div className={styles.actions}>
        {changes.length > 0 && (
          <button
            className={styles.primary}
            type="button"
            disabled={disabled || !selected.size || proposed === undefined}
            onClick={() => {
              if (proposed !== undefined) onApply(proposed);
            }}
          >
            <Check aria-hidden />
            Apply {selected.size} {selected.size === 1 ? "edit" : "edits"}
          </button>
        )}
        <button type="button" disabled={disabled} onClick={onKeep}>
          Keep original
        </button>
      </div>
    </div>
  );
}
