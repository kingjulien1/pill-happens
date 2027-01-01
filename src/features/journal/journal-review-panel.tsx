"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Feather,
  ScanText,
  Settings2,
  Undo2,
  CalendarClock,
  ListChecks,
  BookOpen,
  SunMoon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ItemGroup } from "@/components/ui/item";
import { NoticeSection } from "@/components/ui/notice-section";
import { DeskRow, DeskChoice } from "./journal-desk-row";
import { useDeskChoice } from "./journal-desk-options";
import desk from "./journal-desk.module.css";
import type { ReviewSuggestion } from "./journal-review-preview";
import {
  defaultReviewPreferences,
  type ReviewPreferences,
} from "./lib/journal-editing";
import styles from "./journal-review-panel.module.css";

const Preview = dynamic(() => import("./journal-review-preview"), {
  loading: () => <p role="status">Preparing the edit list…</p>,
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

const selections = [
  { value: "all", label: "All edits" },
  { value: "heading", label: "Heading only" },
  { value: "writing", label: "Body edits only" },
  { value: "none", label: "Start unchecked" },
] as const;
const dailyActions = [
  { value: "suggest", label: "Prepare a preview" },
  { value: "summary", label: "Apply heading" },
  { value: "writing", label: "Apply body edits" },
  { value: "both", label: "Apply heading and edits" },
] as const;
export function JournalReviewPanel({
  scope,
  day,
  note,
  onApply,
  onWrite,
  disabled,
}: {
  scope: string;
  day: string;
  note: string;
  onApply: (next: string) => void;
  onWrite: (opener: HTMLButtonElement) => void;
  disabled: boolean;
}) {
  const [selection, setSelection] = useDeskChoice(
    scope,
    "review-selection",
    selections,
    "all",
  );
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
      <Switch
        aria-label={label}
        className={desk.switch}
        checked={preferences[key]}
        disabled={
          !ready ||
          disabled ||
          working ||
          (key === "automatic" && !scheduled && !preferences.automatic)
        }
        onCheckedChange={(value) => {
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
      <div className={desk.proofHead}>
        <span className={desk.eyeline}>
          <ScanText aria-hidden /> Manual review
        </span>
        <h4>
          {stale
            ? "Review the latest draft"
            : suggestion
              ? "Compare proposed changes"
              : note.trim()
                ? "Give your page a second read"
                : "Ready after your first line"}
        </h4>
        <p>
          {!preferences.enabled
            ? "Reviews are paused for this journal. You can enable them below."
            : stale
              ? "Your page has changed since this comparison. Refresh it before choosing any edits."
              : suggestion
                ? "Compare each passage, select the changes you want, and preview the result."
                : builtIn
                  ? "Check spacing and punctuation and try a heading drawn from your own words."
                  : "Compare a suggested heading and wording with your original. You choose which edits to apply."}
        </p>
        {(!suggestion || stale) && (
          <Button
            size="sm"
            variant="outline"
            disabled={
              disabled ||
              working ||
              (!!note.trim() && (!ready || !preferences.enabled))
            }
            onClick={(event) => {
              if (note.trim()) prepare();
              else onWrite(event.currentTarget);
            }}
          >
            {note.trim() ? <ScanText /> : <Feather />}
            {note.trim()
              ? stale
                ? "Refresh comparison"
                : "Find edits"
              : "Open editor"}
          </Button>
        )}
      </div>
      {preferences.enabled && suggestion && !stale && (
        <Preview
          key={suggestion.sourceHash + selection}
          initialSelection={selection}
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
        <Button
          variant="ghost"
          size="sm"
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
        </Button>
      )}
      <div className={desk.prefHeading}>
        <Settings2 aria-hidden /> Review preferences
      </div>
      <ItemGroup className={desk.rows}>
        <DeskRow
          icon={BookOpen}
          title="Writing suggestions"
          description="Make manual comparisons available for this journal. Pausing also stops scheduled reviews."
        >
          {toggle("enabled", "Writing suggestions")}
        </DeskRow>
        <DeskRow
          icon={ListChecks}
          title="Starting selection"
          description="Choose which edits are checked when you open a comparison. Changing this resets your selections. This preference stays on this device."
        >
          <DeskChoice
            label="Starting selection"
            value={selection}
            options={selections}
            onChange={setSelection}
          />
        </DeskRow>
        <DeskRow
          icon={SunMoon}
          title="Check-in context"
          description="Include available morning and evening details when preparing suggestions. Turning this off keeps the review focused on the writing."
        >
          {toggle("includeCheckIns", "Include check-in context")}
        </DeskRow>
        <DeskRow
          icon={CalendarClock}
          title="After the day ends"
          description={
            scheduled
              ? "Prepare a review when the tracking day has ended. Manual reviews remain available during the day."
              : "Scheduled reviews are unavailable for this journal. Manual review is available whenever you have writing."
          }
        >
          {toggle("automatic", "Schedule review after the day ends")}
          {scheduled && preferences.automatic && (
            <>
              <p>
                Choose what the scheduled review may apply to saved writing.
              </p>
              <DeskChoice
                label="Scheduled review action"
                value={preferences.dailyAction ?? "suggest"}
                options={dailyActions}
                disabled={disabled || working || !ready || !preferences.enabled}
                onChange={(value) =>
                  void perform(async () => {
                    const result = await reviewRequest(endpoint, "PATCH", {
                      action: "daily-action",
                      value,
                    });
                    setPreferences(result.preferences);
                  })
                }
              />
            </>
          )}
        </DeskRow>
      </ItemGroup>
      {preferences.enabled &&
        preferences.automatic &&
        scheduled &&
        preferences.dailyAction &&
        preferences.dailyAction !== "suggest" && (
          <NoticeSection className={desk.notice} tint="var(--color-amber-300)">
            Scheduled reviews can change saved pages automatically. Choose
            “Prepare a preview” to approve changes yourself.
          </NoticeSection>
        )}
      {(!ready || working || status) && (
        <p role="status">
          {working ? "Working…" : status || "Loading review settings…"}
        </p>
      )}
      {!ready && status && (
        <Button
          variant="outline"
          size="sm"
          className={styles.undo}
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Retry
        </Button>
      )}
    </section>
  );
}
