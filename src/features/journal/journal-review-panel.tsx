"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  defaultReviewPreferences,
  type ReviewPreferences,
} from "./lib/journal-editing";
import styles from "./journal-check-in.module.css";

type Suggestion = {
  markdown: string;
  summary: string;
  source: string;
  sourceHash: string;
};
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
  disabled,
}: {
  day: string;
  note: string;
  onApply: (next: string) => void;
  disabled: boolean;
}) {
  const [preferences, setPreferences] = useState<ReviewPreferences>(
    defaultReviewPreferences,
  );
  const [ready, setReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const [scheduled, setScheduled] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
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
      setWorking(false);
    }
  }
  function toggle(key: keyof ReviewPreferences, label: string) {
    return (
      <label className={styles.reviewSwitch}>
        <span>{label}</span>
        <input
          type="checkbox"
          role="switch"
          checked={preferences[key]}
          disabled={!ready || working}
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
  return (
    <section className={styles.reviewPanel} aria-label="Writing review">
      <header>
        <Sparkles size={20} aria-hidden="true" />
        {toggle("enabled", "Writing review")}
      </header>
      {ready && preferences.enabled && (
        <>
          <p>
            Prepare a suggested edit and a short heading. Choose whether to
            apply it to your page.
          </p>
          {toggle("automatic", "Review new and edited pages daily")}
          <small>
            {scheduled
              ? "Runs after the journal day ends. You can review today’s writing manually at any time."
              : "Daily reviews require the journal’s scheduled editing service."}
          </small>
          {toggle("includeCheckIns", "Include morning and evening check-ins")}
          <details>
            <summary>See an example</summary>
            <p>
              “i went for a walk it helped” could become “i went for a walk. it
              helped.” If you include check-ins, the editor can use that day’s
              mood, sleep and reflections to understand a reference in your
              writing.
            </p>
          </details>
          <div className={styles.actions}>
            <button
              type="button"
              disabled={working || !note.trim()}
              onClick={() =>
                void perform(async () => {
                  const result = await reviewRequest(endpoint, "POST", {
                    day,
                    note,
                  });
                  setSuggestion({ ...result, source: note });
                })
              }
            >
              <Sparkles /> Review this page
            </button>
          </div>
          {working && <small role="status">Working…</small>}
          {suggestion && (
            <div className={styles.reviewResult}>
              <strong>{suggestion.summary}</strong>
              <details>
                <summary>Read suggested version</summary>
                <pre className={styles.suggestion}>{suggestion.markdown}</pre>
              </details>
              <div className={styles.actions}>
                <button
                  type="button"
                  disabled={working || disabled || note !== suggestion.source}
                  onClick={() => {
                    onApply(suggestion.markdown);
                    setSuggestion(null);
                    setStatus("Suggestion applied.");
                  }}
                >
                  Apply suggestion
                </button>
                <button
                  type="button"
                  disabled={working}
                  onClick={() =>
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
                >
                  Keep original
                </button>
              </div>
              {note !== suggestion.source && (
                <small>
                  The page has changed. Review it again for an updated
                  suggestion.
                </small>
              )}
            </div>
          )}
        </>
      )}
      {status && <p role="status">{status}</p>}
      {!ready && status && (
        <button type="button" onClick={() => setAttempt((n) => n + 1)}>
          Retry
        </button>
      )}
    </section>
  );
}
