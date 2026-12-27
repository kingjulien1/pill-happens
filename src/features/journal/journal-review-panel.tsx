"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Feather, ScanText, Settings2, Undo2 } from "lucide-react";
import type { ReviewSuggestion } from "./journal-review-preview";
import {
  defaultReviewPreferences,
  type ReviewPreferences,
} from "./lib/journal-editing";
import styles from "./journal-review-panel.module.css";

const Preview = dynamic(() => import("./journal-review-preview"), {
  loading: () => <p role="status">Opening comparison…</p>,
});
const endpoint = "/api/journal/suggest";

async function reviewRequest(
  url: string,
  method: string,
  body?: unknown,
  signal?: AbortSignal,
) {
  const response = await fetch(url, {
    method,
    signal,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Writing review is unavailable.");
  return result;
}

export function JournalReviewPanel({
  day,
  note,
  onApply,
  onWrite,
  disabled,
}: {
  day: string;
  note: string;
  onApply: (next: string) => void;
  onWrite: () => void;
  disabled: boolean;
}) {
  const inFlight = useRef(false);
  const [preferences, setPreferences] = useState<ReviewPreferences>(
    defaultReviewPreferences,
  );
  const [ready, setReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const [builtIn, setBuiltIn] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const [suggestion, setSuggestion] = useState<ReviewSuggestion | null>(null);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    reviewRequest(
      endpoint + "?day=" + encodeURIComponent(day),
      "GET",
      undefined,
      controller.signal,
    )
      .then((result) => {
        setPreferences(result.preferences);
        setScheduled(result.scheduled);
        setBuiltIn(result.builtIn);
        setSuggestion(result.suggestion);
        setReady(true);
        setStatus("");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus("The review settings could not be loaded.");
      });
    return () => controller.abort();
  }, [day, attempt]);

  async function perform(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorking(true);
    setStatus("");
    try {
      await action();
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The request failed. Please try again.",
      );
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  }
  function toggle(key: keyof typeof defaultReviewPreferences, label: string) {
    return (
      <label className={styles.switch}>
        <span>{label}</span>
        <input
          type="checkbox"
          role="switch"
          checked={preferences[key]}
          disabled={
            !ready ||
            working ||
            (key === "automatic" && !scheduled && !preferences.automatic)
          }
          onChange={(event) => {
            const value = event.target.checked;
            const previous = preferences;
            setPreferences({ ...previous, [key]: value });
            void perform(async () => {
              try {
                const result = await reviewRequest(endpoint, "PATCH", {
                  action: "preference",
                  key,
                  value,
                });
                setPreferences(result.preferences);
                if (key !== "automatic") setSuggestion(null);
              } catch (error) {
                setPreferences(previous);
                throw error;
              }
            });
          }}
        />
      </label>
    );
  }
  const stale = Boolean(suggestion && note !== suggestion.source);
  function prepare() {
    void perform(async () => {
      const result = await reviewRequest(endpoint, "POST", { day, note });
      setSuggestion({ ...result, source: note });
    });
  }
  return (
    <section className={styles.panel} aria-label="Writing review">
      <header className={styles.header}>
        <span className={styles.nib}>
          <Feather aria-hidden />
        </span>
        {toggle("enabled", "Page review")}
      </header>
      {ready && preferences.enabled && (
        <>
          <div className={styles.intro}>
            <h4>
              {stale
                ? "Your page has changed"
                : suggestion
                  ? "Review your changes"
                  : note.trim()
                    ? "Give this page a second read"
                    : "Start with your own words"}
            </h4>
            <p>
              {stale
                ? "Prepare a fresh comparison for this version."
                : suggestion
                  ? "Choose a heading, writing edits, or both. Compare the wording before applying it."
                  : !note.trim()
                    ? "Write a few lines to preview a heading and edits for this page."
                    : builtIn
                      ? "Preview a heading drawn from your writing and a light edit of its spacing and punctuation."
                      : "Preview a short heading and suggested wording alongside your original."}
            </p>
          </div>
          {(!suggestion || stale) && (
            <div className={styles.actions}>
              <button
                className={styles.primary}
                type="button"
                disabled={working || disabled}
                onClick={note.trim() ? prepare : onWrite}
              >
                {note.trim() ? <ScanText /> : <Feather />}
                {note.trim()
                  ? stale
                    ? "Refresh comparison"
                    : "Review this page"
                  : "Open editor"}
              </button>
            </div>
          )}
          {suggestion && !stale && (
            <Preview
              key={suggestion.sourceHash}
              day={day}
              suggestion={suggestion}
              disabled={working || disabled}
              onApply={(next) => {
                if (note !== suggestion.source || disabled || working) return;
                setUndo({ before: note, after: next });
                onApply(next);
                setSuggestion(null);
                setStatus("Changes applied.");
              }}
              onKeep={() =>
                void perform(async () => {
                  await reviewRequest(endpoint, "PATCH", {
                    action: "dismiss",
                    day,
                    sourceHash: suggestion.sourceHash,
                  });
                  setSuggestion(null);
                  setStatus("Original kept.");
                })
              }
            />
          )}
          {undo && note === undo.after && (
            <button
              className={styles.undo}
              type="button"
              disabled={disabled || working}
              onClick={() => {
                onApply(undo.before);
                setUndo(null);
                setSuggestion(null);
                setStatus("Original restored.");
              }}
            >
              <Undo2 /> Undo last review
            </button>
          )}
          <details className={styles.settings}>
            <summary>
              <Settings2 aria-hidden /> Review settings{" "}
              <small>
                {preferences.automatic && scheduled ? "Daily" : "Manual"}
              </small>
            </summary>
            <div>
              {toggle(
                "includeCheckIns",
                "Include morning and evening check-ins",
              )}
              {toggle("automatic", "Review after the journal day ends")}
              {!scheduled && (
                <p>Daily reviews require the scheduled editing service.</p>
              )}
              {preferences.automatic && scheduled && (
                <label className={styles.mode}>
                  After the day ends
                  <select
                    value={preferences.dailyAction ?? "suggest"}
                    disabled={working}
                    onChange={(event) => {
                      const value = event.target.value;
                      void perform(async () => {
                        const result = await reviewRequest(endpoint, "PATCH", {
                          action: "daily-action",
                          value,
                        });
                        setPreferences(result.preferences);
                      });
                    }}
                  >
                    <option value="suggest">Prepare suggestions</option>
                    <option value="summary">Apply heading</option>
                    <option value="writing">Apply writing edits</option>
                    <option value="both">Apply heading and edits</option>
                  </select>
                </label>
              )}
            </div>
          </details>
        </>
      )}
      {(!ready || working || status) && (
        <p role="status">
          {working ? "Working…" : status || "Loading review settings…"}
        </p>
      )}
      {!ready && status && (
        <button
          className={styles.undo}
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Retry
        </button>
      )}
    </section>
  );
}
