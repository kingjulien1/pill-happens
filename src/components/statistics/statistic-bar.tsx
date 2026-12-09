import type { CSSProperties, ReactNode } from "react";
import { statisticColors } from "./statistics-theme";
import styles from "./statistic-bar.module.css";

type Tone = keyof typeof statisticColors;
type Segment = {
  label: string;
  value: number | null;
  display?: ReactNode;
  tone?: Tone;
};
const sequence: Tone[] = ["blue", "violet", "fuchsia"];

export function percentLabel(share: number) {
  const rounded = Math.round(share * 100);
  if (share > 0 && !rounded) return "<1%";
  if (rounded === 100 && share < 1) return ">99%";
  return rounded + "%";
}

/** Values determine geometry. display can retain original units or an unknown value.
 * maximum leaves unused track space; marker uses the same units as the values. */
export function StatisticBar({
  segments,
  label,
  maximum,
  marker,
  compact = false,
  unitDivisions = false,
  height,
  className,
}: {
  segments: readonly Segment[];
  label: string;
  maximum?: number;
  marker?: number;
  compact?: boolean;
  unitDivisions?: boolean;
  height?: string;
  className?: string;
}) {
  const parts = segments.map((segment, i) => ({
    ...segment,
    magnitude:
      segment.value !== null && Number.isFinite(segment.value)
        ? Math.max(0, segment.value)
        : 0,
    color: statisticColors[segment.tone ?? sequence[i % sequence.length]],
  }));
  const total = parts.reduce((sum, part) => sum + part.magnitude, 0);
  const extent = Math.max(
    total,
    maximum !== undefined && Number.isFinite(maximum) ? maximum : 0,
  );
  const slices: Array<
    (typeof parts)[number] & {
      start: number;
      center: number;
      share: number;
      raised: boolean;
    }
  > = [];
  let start = 0;
  for (const part of parts) {
    if (!part.magnitude) continue;
    const share = part.magnitude / extent;
    const center = start + share / 2;
    const previous = slices.at(-1);
    const raised: boolean =
      !!previous && !previous.raised && center - previous.center < 0.17;
    slices.push({ ...part, start, center, share, raised });
    start += share;
  }
  const marked =
    marker !== undefined && extent > 0 && marker >= 0 && marker <= extent;
  return (
    <span
      className={[styles.bar, className].filter(Boolean).join(" ")}
      data-unit-divisions={unitDivisions || undefined}
      data-compact={compact || undefined}
      data-stagger={slices.some((part) => part.raised) || undefined}
      style={{ "--bar-height": height } as CSSProperties}
    >
      <span
        className={styles.plot}
        role="img"
        aria-label={
          compact || !slices.length
            ? label
            : [
                label,
                ...slices.map(
                  (part) => part.label + " " + percentLabel(part.share),
                ),
              ].join(", ")
        }
      >
        <span className={styles.track}>
          {slices.map((part, i) => (
            <span
              key={part.label}
              className={styles.slice}
              data-final={
                (unitDivisions && i === slices.length - 1) || undefined
              }
              style={
                {
                  insetInlineStart: part.start * 100 + "%",
                  width: part.share * 100 + "%",
                  ...(unitDivisions && {
                    "--units": Math.max(1, part.magnitude),
                    "--cells": Math.ceil(part.magnitude),
                  }),
                  "--gap": i === slices.length - 1 ? "0px" : "min(3px, 30%)",
                  "--pigment": part.color,
                } as CSSProperties
              }
            />
          ))}
          {marked && (
            <span
              className={styles.marker}
              style={{ left: (marker / extent) * 100 + "%" }}
            />
          )}
        </span>
        {!compact &&
          slices.map((part) => (
            <span
              key={part.label}
              className={styles.tick}
              data-raised={part.raised || undefined}
              style={
                {
                  left: part.center * 100 + "%",
                  "--pigment": part.color,
                } as CSSProperties
              }
            />
          ))}
        {!compact &&
          slices.map((part) => (
            <span
              key={part.label}
              className={styles.percentage}
              data-raised={part.raised || undefined}
              style={
                {
                  left: `clamp(1rem, ${part.center * 100}%, calc(100% - 1rem))`,
                  "--pigment": part.color,
                } as CSSProperties
              }
            >
              {percentLabel(part.share).slice(0, -1)}
              <small>%</small>
            </span>
          ))}
      </span>
      {!compact && parts.length > 0 && (
        <span className={styles.legend}>
          {parts.map((part) => (
            <span
              className={styles.item}
              key={part.label}
              style={{ "--pigment": part.color } as CSSProperties}
            >
              <span className={styles.label}>
                <i aria-hidden="true" />
                {part.label}
              </span>
              <strong>{part.display ?? part.value ?? "—"}</strong>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** A single-value use of the same bar, with a numeric accessible progress range. */
export function StatisticMeter({
  label,
  value,
  maximum,
  height,
  className,
  tone = "blue",
  valueText,
}: {
  label: string;
  value: number | null;
  maximum: number;
  height?: string;
  className?: string;
  tone?: Tone;
  valueText?: string;
}) {
  const end = Math.max(0, maximum);
  const magnitude = Math.min(end, Math.max(0, value ?? 0));
  return (
    <span
      className={className}
      style={{ display: "block" }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={end}
      aria-valuenow={value === null ? undefined : magnitude}
      aria-valuetext={valueText}
    >
      <StatisticBar
        compact
        label={label}
        maximum={end}
        height={height}
        segments={[{ label, value: magnitude, tone }]}
      />
    </span>
  );
}
