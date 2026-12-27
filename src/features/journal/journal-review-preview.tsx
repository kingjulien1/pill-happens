"use client";

import { useId, useMemo, useState } from "react";
import { Check, Columns2, FileText } from "lucide-react";
import { applyJournalReview } from "./lib/journal-enhancement";
import type { ReviewPart } from "./lib/journal-editing";
import styles from "./journal-review-panel.module.css";

export type ReviewSuggestion = {
  markdown: string;
  summary: string;
  source: string;
  sourceHash: string;
};

// Trim only matching boundary lines. Repeated lines inside the edit keep their order.
function changedPassage(original: string, proposed: string) {
  const before = original.split("\n");
  const after = proposed.split("\n");
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  let end = 0;
  while (start < shorter && before[start] === after[start]) start++;
  while (
    end < shorter - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end++;
  function excerpt(lines: string[], empty: string) {
    const changed = lines.slice(start, lines.length - end);
    if (!changed.length) return empty;
    const text = changed.join("\n");
    return text.trim()
      ? text
      : changed.length === 1
        ? "Blank line"
        : changed.length + " blank lines";
  }
  return {
    before: excerpt(before, "No previous text"),
    after: excerpt(after, "Passage removed"),
  };
}

const parts = [
  ["summary", "Heading"],
  ["writing", "Writing"],
  ["both", "Both"],
] as const;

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
  const id = useId();
  const [part, setPart] = useState<ReviewPart>("both");
  const [showFull, setShowFull] = useState(false);
  const proposed = useMemo(() => {
    try {
      return applyJournalReview(day, suggestion.source, suggestion, part);
    } catch {
      // Combining parts can exceed the length limit even when each complete page fits.
      return undefined;
    }
  }, [day, suggestion, part]);
  const passage = useMemo(
    () =>
      proposed !== undefined && proposed !== suggestion.source
        ? changedPassage(suggestion.source, proposed)
        : null,
    [proposed, suggestion.source],
  );
  return (
    <div className={styles.preview}>
      <fieldset className={styles.parts}>
        <legend>What to apply</legend>
        {parts.map(([value, name]) => (
          <label key={value}>
            <input
              type="radio"
              name={id}
              value={value}
              checked={value === part}
              onChange={() => setPart(value)}
            />
            <span>{name}</span>
          </label>
        ))}
      </fieldset>
      {proposed === undefined ? (
        <p>
          This selection exceeds the page length limit. Choose another option.
        </p>
      ) : !passage ? (
        <p>Your current page already matches this selection.</p>
      ) : (
        <>
          <div className={styles.previewHeading}>
            <strong>{showFull ? "Proposed page" : "Changed passage"}</strong>
            <button
              type="button"
              aria-pressed={showFull}
              onClick={() => setShowFull(!showFull)}
            >
              {showFull ? <Columns2 /> : <FileText />}
              {showFull ? "See changes" : "Read full page"}
            </button>
          </div>
          <div
            className={styles.paper}
            tabIndex={0}
            role="region"
            aria-label="Review comparison"
          >
            {showFull ? (
              <p>{proposed}</p>
            ) : (
              <>
                <div>
                  <small>Original</small>
                  <p>{passage.before}</p>
                </div>
                <div data-proposed>
                  <small>Suggested</small>
                  <p>{passage.after}</p>
                </div>
              </>
            )}
          </div>
        </>
      )}
      <div className={styles.actions}>
        <button
          className={styles.primary}
          type="button"
          disabled={disabled || !passage}
          onClick={() => {
            if (proposed !== undefined) onApply(proposed);
          }}
        >
          <Check />
          {part === "summary"
            ? "Apply heading"
            : part === "writing"
              ? "Apply writing edits"
              : "Apply both"}
        </button>
        <button type="button" disabled={disabled} onClick={onKeep}>
          Keep original
        </button>
      </div>
    </div>
  );
}
