"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Check, ListChecks, RefreshCw, X } from "lucide-react";
import {
  readReportValue,
  reportLabels,
  sleepCycleMetrics,
  type ReportKey,
  type ReportValues,
} from "@/lib/sleep-cycle-report";
import { SleepReportRecovery } from "./sleep-report-recovery";
import { Button } from "./ui/button";
import styles from "./sleep-cycle-import.module.css";
import motion from "./sleep-report-review.module.css";

export type ReportSource = {
  retry?: boolean;
  image: () => Promise<File | null>;
};
type Phase =
  "enter" | "scan" | "finish" | "exit" | "review" | "interrupted" | "error";
const keys = Object.keys(reportLabels) as ReportKey[];
const entryMs = 500;

function normalize(key: ReportKey, value: string) {
  if (key.endsWith("Minutes")) {
    return /^\d+$/.test(value)
      ? readReportValue(key, value + "min")
      : undefined;
  }
  return readReportValue(key, value);
}

export function SleepReportReview({
  source,
  disabled,
  onApply,
  onDiscard,
  onPaste,
  onFile,
}: {
  source: ReportSource;
  disabled: boolean;
  onApply: (values: ReportValues) => void;
  onDiscard: () => void;
  onPaste: () => void;
  onFile: (file: File) => void;
}) {
  const gradient = useId();
  const ring = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLOutputElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("enter");
  const [error, setError] = useState("");
  const [values, setValues] = useState<ReportValues>({});
  const [detected, setDetected] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0,
      timer = 0,
      target = 12,
      shown = 0,
      velocity = 0,
      angle = 0;
    let complete = false,
      previousTime = 0,
      lastNumber = -1;
    let failure = "",
      firstScanFrame: number | undefined;
    const paint = (time: number) => {
      firstScanFrame ??= time;
      const dt = Math.min((time - (previousTime || time)) / 1000, 0.05);
      previousTime = time;
      // Ease into each OCR burst. Longer advances crest and coast several
      // times, with the displayed progress driving the rotor's momentum.
      const wave = 0.58 + 0.42 * Math.cos(shown * 0.48);
      const desired = Math.min(64, (target - shown) * 3.8) * wave;
      velocity += (desired - velocity) * (1 - Math.exp(-7 * dt));
      shown = reduced ? target : Math.min(target, shown + velocity * dt);
      if (target - shown < 0.14) shown = target;
      angle = (angle + (120 + velocity * 8) * dt) % 360;
      ring.current?.style.setProperty("--offset", String(100 - shown));
      ring.current?.style.setProperty("--filled", shown > 0 ? "1" : "0");
      if (!reduced) ring.current?.style.setProperty("--angle", angle + "deg");
      const rounded = Math.floor(shown);
      if (rounded !== lastNumber) {
        if (number.current) number.current.textContent = String(rounded);
        gauge.current?.setAttribute("aria-valuenow", String(rounded));
        lastNumber = rounded;
      }
      if (failure && time - firstScanFrame >= 850 && rounded > 0) {
        setError(failure);
        setPhase("interrupted");
        timer = window.setTimeout(() => setPhase("error"), reduced ? 0 : 280);
        return;
      }
      if (!complete || shown < 100) {
        frame = requestAnimationFrame(paint);
        return;
      }
      setPhase("finish");
      timer = window.setTimeout(
        () => {
          setPhase("exit");
          timer = window.setTimeout(
            () => setPhase("review"),
            reduced ? 0 : 550,
          );
        },
        reduced ? 0 : 560,
      );
    };
    async function scan() {
      setPhase("scan");
      frame = requestAnimationFrame(paint);
      try {
        const file = await source.image();
        signal.throwIfAborted();
        if (!file) throw Error("No report image was selected.");
        const { readSleepCycleImage } =
          await import("@/lib/read-sleep-cycle-image");
        signal.throwIfAborted();
        const result = await readSleepCycleImage(file, signal, (count) => {
          target = Math.max(target, (count / keys.length) * 96);
        });
        signal.throwIfAborted();
        const found = Object.keys(result).length;
        if (!found)
          throw Error(
            "No readings found. Try the full portrait report from Sleep Cycle.",
          );
        setValues(result);
        setDetected(found);
        target = 100;
        complete = true;
      } catch (reason) {
        if (signal.aborted) return;
        failure =
          reason instanceof Error
            ? reason.message || "Couldn’t read this image."
            : "Couldn’t read this image.";
      }
    }
    frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => void scan(), reduced ? 0 : entryMs);
    });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [source]);

  const selected: ReportValues = {};
  const invalid = keys.filter((key) => {
    const raw = values[key]?.trim();
    if (!raw) return false;
    const value = normalize(key, raw);
    if (value === undefined) return true;
    selected[key] = value;
    return false;
  });

  if (phase === "error")
    return (
      <SleepReportRecovery
        message={error}
        disabled={disabled}
        onPaste={onPaste}
        onFile={onFile}
        onManual={() => setPhase("review")}
        onBack={onDiscard}
      />
    );
  if (phase === "review")
    return (
      <div
        className={styles.review + " " + motion.reveal}
        data-sleep-report-review
      >
        <div className={styles.reviewHeading}>
          <strong>
            <ListChecks size={16} aria-hidden="true" />
            {detected ? "Check the readings" : "Enter your readings"}
          </strong>
          <span>
            {detected ? (
              <>
                <strong>{detected}</strong> / {keys.length} found
              </>
            ) : (
              "Manual entry"
            )}
          </span>
        </div>
        <p className={styles.hint}>
          Correct any reading or leave it blank to keep that field in your
          draft.
        </p>
        <fieldset className={styles.readingFields} disabled={disabled}>
          <legend className="sr-only">Sleep report readings</legend>
          {keys.map((key) => {
            const clock = key === "lightsOut" || key === "gotUp";
            const unit = key.endsWith("Minutes")
              ? "min"
              : key in sleepCycleMetrics
                ? sleepCycleMetrics[key as keyof typeof sleepCycleMetrics].unit
                : "";
            return (
              <label key={key}>
                <span>
                  {reportLabels[key]} {unit && `(${unit})`}
                </span>
                <input
                  type={clock ? "time" : "text"}
                  inputMode={
                    clock
                      ? undefined
                      : key === "coughingRate"
                        ? "decimal"
                        : "numeric"
                  }
                  placeholder="Not read"
                  value={values[key] ?? ""}
                  aria-invalid={invalid.includes(key)}
                  onChange={(event) =>
                    setValues({ ...values, [key]: event.target.value })
                  }
                />
              </label>
            );
          })}
        </fieldset>
        {invalid.length > 0 && (
          <p role="status" className={styles.hint}>
            Check {invalid.map((key) => reportLabels[key]).join(", ")}. Use
            whole minutes up to 1440, scores from 0 to 100, or a nonnegative
            coughing rate.
          </p>
        )}
        <div className={styles.reviewActions}>
          <Button
            type="button"
            className={styles.reviewApply}
            disabled={
              disabled || invalid.length > 0 || !Object.keys(selected).length
            }
            onClick={() => onApply(selected)}
            data-sleep-apply
          >
            <Check size={15} />
            Use These Readings
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={styles.reviewDiscard}
            onClick={onDiscard}
          >
            <X size={14} />
            Discard
          </Button>
        </div>
      </div>
    );
  return (
    <div className={motion.stage} data-phase={phase}>
      <div
        className={motion.dial}
        ref={ring}
        style={{ "--entry-time": entryMs + "ms" } as CSSProperties}
      >
        <div
          className={motion.gauge}
          role="progressbar"
          ref={gauge}
          aria-label="Reading sleep report"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          <svg
            className={motion.scene}
            viewBox="0 0 160 160"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={gradient}
                x1="0"
                x2="1"
                y1="0"
                y2="1"
                gradientUnits="objectBoundingBox"
              >
                <stop stopColor="var(--color-indigo-400)" />
                <stop offset=".42" stopColor="var(--color-violet-400)" />
                <stop offset=".72" stopColor="var(--color-fuchsia-500)" />
                <stop offset="1" stopColor="var(--color-pink-600)" />
              </linearGradient>
            </defs>
            <circle className={motion.track} cx="80" cy="80" r="64" />
            <g stroke={`url(#${gradient})`} transform="rotate(-90 80 80)">
              <circle
                className={motion.glow}
                cx="80"
                cy="80"
                r="64"
                pathLength="100"
              />
              <circle
                className={motion.arc}
                cx="80"
                cy="80"
                r="64"
                pathLength="100"
              />
            </g>
          </svg>
          <div className={motion.value} aria-hidden="true">
            <output ref={number} aria-live="off">
              0
            </output>
            <small>%</small>
          </div>
          <div className={motion.hub}>
            <RefreshCw aria-hidden="true" />
          </div>
        </div>
        <div className={motion.burst} aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--ray": (i * 360) / 14 + "deg",
                  "--delay": (i % 3) * 30 + "ms",
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
      <p role="status">
        {phase === "finish" || phase === "exit"
          ? "Readings ready"
          : phase === "enter"
            ? "Opening report…"
            : "Reading your night…"}
      </p>
    </div>
  );
}
