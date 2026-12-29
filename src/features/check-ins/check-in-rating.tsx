"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { CloudCog } from "lucide-react";
import { Label } from "@/components/ui/label";
import styles from "./check-in-rating.module.css";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import layout from "./sleep/morning-sleep-fields.module.css";

export function CheckInRatingsSection({
  headingId,
  title,
  detail,
  description,
  period,
  children,
  footer,
}: {
  headingId: string;
  title: string;
  detail: ReactNode;
  description: string;
  period: "morning" | "evening";
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <DialogSubsection
      caption={title}
      headingId={headingId}
      detail={detail}
      description={description}
    >
      <section
        className={layout.section}
        aria-labelledby={headingId}
        data-check-in-section={`${period}-ratings`}
        data-evening-day-ratings={period === "evening" ? "" : undefined}
        data-reflection-panel={period === "evening" ? "ratings" : undefined}
      >
        <div className={layout.ratings}>{children}</div>
        {footer}
      </section>
    </DialogSubsection>
  );
}

/** A native optional rating, shared by Morning sleep and Evening check-ins. */
export function CheckInRating({
  id,
  name,
  label,
  value,
  low,
  high,
  disabled,
  onChange,
  description,
  morning = false,
  spectrum = morning,
  fieldNote,
  noteId,
}: {
  id: string;
  name: string;
  label: string;
  value: number | null;
  low: string;
  high: string;
  disabled: boolean;
  onChange: (next: number | null) => void;
  description?: string;
  morning?: boolean;
  spectrum?: boolean;
  fieldNote?: ReactNode;
  noteId?: string;
}) {
  const rated = value !== null;
  const range = useRef<HTMLInputElement>(null);
  const descriptionId = description ? `${id}-description` : undefined;

  const score = rated && (
    <>
      <strong>{value}</strong>
      <span> / 10</span>
    </>
  );

  return (
    <div
      className={styles.rating}
      data-check-in-rating={name}
      data-check-in-section={morning ? undefined : name}
      data-morning-sleep-rating={morning ? name : undefined}
      data-sleep-rating={morning ? name : undefined}
      data-rating-spectrum={spectrum || undefined}
      data-rated={rated}
    >
      <div className={styles.ratingHeading}>
        <Label htmlFor={id}>
          {morning && <CloudCog aria-hidden size={12} />} {label}
        </Label>
        {rated && (
          <div className={styles.ratingValue}>
            {morning ? (
              <output
                htmlFor={id}
                data-check-in-rating-value
                data-morning-rating-value
              >
                {score}
              </output>
            ) : (
              <button
                type="button"
                className={styles.clearRating}
                data-check-in-rating-value
                aria-label={`Clear ${label.toLowerCase()} rating, ${value} of 10`}
                title="Clear this rating"
                disabled={disabled}
                onClick={() => {
                  onChange(null);
                  range.current?.focus();
                }}
              >
                {score}
              </button>
            )}
          </div>
        )}
      </div>
      <input
        ref={range}
        id={id}
        name={name}
        data-check-in-rating-input={name}
        data-sleep-field={morning ? name : undefined}
        className={styles.range}
        type="range"
        min={1}
        max={10}
        step={1}
        value={value ?? 1}
        disabled={disabled}
        aria-describedby={[`${id}-scale`, descriptionId, noteId]
          .filter(Boolean)
          .join(" ")}
        aria-valuetext={rated ? `${value} of 10` : "Not rated"}
        style={
          {
            "--rating-progress": rated ? `${((value - 1) / 9) * 100}%` : "0%",
          } as CSSProperties
        }
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={(event) => {
          // Native ranges may not emit change when an unanswered minimum is tapped.
          if (!rated && !disabled && event.isPrimary && event.button === 0)
            onChange(Number(event.currentTarget.value));
        }}
        onKeyDown={(event) => {
          if (
            !rated &&
            !disabled &&
            ["Home", "ArrowLeft", "ArrowDown"].includes(event.key)
          ) {
            event.preventDefault();
            onChange(1);
          }
        }}
      />
      <div id={`${id}-scale`} className={styles.ratingCaptions}>
        <span>
          <strong>1</strong> · {low}
        </span>
        <span>
          <strong>10</strong> · {high}
        </span>
      </div>
      {fieldNote}
      {description && (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      )}
    </div>
  );
}
