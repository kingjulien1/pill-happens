"use client";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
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
  initialSelection,
  disabled,
  onApply,
  onKeep,
}: {
  initialSelection: "all" | "heading" | "writing" | "none";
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
  const [comparison, setComparison] = useState<number | null>(null);
  const [showPage, setShowPage] = useState(false);
  const all = () => new Set(changes.map((_, index) => index));
  const [selected, setSelected] = useState(
    () =>
      new Set(
        changes.flatMap((change, i) =>
          initialSelection === "all" ||
          (initialSelection === "heading" && change.label === "Page heading") ||
          (initialSelection === "writing" && change.label !== "Page heading")
            ? [i]
            : [],
        ),
      ),
  );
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
            <Button
              variant="outline"
              size="sm"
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
            </Button>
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
                  <Toggle
                    className={styles.pick}
                    pressed={selected.has(index)}
                    disabled={disabled}
                    aria-label={"Include " + change.label}
                    onPressedChange={() => toggle(index)}
                  >
                    <Check aria-hidden />
                  </Toggle>
                  <div className={styles.comparison}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-expanded={comparison === index}
                      onClick={() =>
                        setComparison(comparison === index ? null : index)
                      }
                    >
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
                    </Button>
                    {comparison === index && (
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
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {proposed === undefined ? (
            <p role="alert">
              This selection exceeds the page length limit. Choose fewer edits.
            </p>
          ) : (
            <div className={styles.pagePreview}>
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showPage}
                onClick={() => setShowPage(!showPage)}
              >
                <BookOpen aria-hidden /> Preview selected edits{" "}
                <ChevronDown aria-hidden />
              </Button>
              {showPage && (
                <div
                  className={styles.paper}
                  role="region"
                  aria-label="Page preview"
                  tabIndex={0}
                >
                  <p>{proposed}</p>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <p>Your page already matches the suggestion.</p>
      )}
      <div className={styles.actions}>
        {changes.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className={styles.primary}
            type="button"
            disabled={disabled || !selected.size || proposed === undefined}
            onClick={() => {
              if (proposed !== undefined) onApply(proposed);
            }}
          >
            <Check aria-hidden />
            Apply {selected.size} {selected.size === 1 ? "edit" : "edits"}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={disabled}
          onClick={onKeep}
        >
          Keep original
        </Button>
      </div>
    </div>
  );
}
