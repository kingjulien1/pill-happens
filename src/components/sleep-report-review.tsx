"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from "react";
import { MoonStar, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { reportLabels } from "@/lib/sleep-cycle-report";
import {
  parseMorningSleepDraft,
  withSleepStageTotals,
  type MorningSleepDraft,
} from "@/lib/morning-sleep";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { IntakePrimaryButton } from "./intake-primary-button";
import { SaveStatusLine } from "./save-status-line";
import navigation from "./dialog-footer-navigation.module.css";
import fields from "./morning-sleep-fields.module.css";
import checkIn from "./daily-check-in.module.css";
import { SleepReportRecovery } from "./sleep-report-recovery";
import styles from "./sleep-cycle-import.module.css";
import motion from "./sleep-report-review.module.css";

export type ReportSource = {
  retry?: boolean;
  image: () => Promise<File | null>;
};
type Phase =
  "enter" | "scan" | "finish" | "exit" | "review" | "interrupted" | "error";
const keys = Object.keys(reportLabels);
const entryMs = 500;
const expandMs = 580;
const arcStops = [
  { at: 0, color: "var(--color-indigo-400)" },
  { at: 0.42, color: "var(--color-violet-400)" },
  { at: 0.72, color: "var(--color-fuchsia-500)" },
  { at: 1, color: "var(--color-pink-600)" },
];
const intakeAccents = [
  "sky-500",
  "sky-300",
  "purple-200",
  "blue-400",
  "indigo-500",
];

// Project the moving tip onto the SVG's diagonal gradient in circle space.
function arcTipColor(progress: number) {
  const angle = (progress * Math.PI) / 50;
  const position = (2 + Math.cos(angle) + Math.sin(angle)) / 4;
  const upper = arcStops.findIndex((stop) => stop.at >= position);
  const from = arcStops[upper - 1];
  const to = arcStops[upper];
  const weight = (100 * (position - from.at)) / (to.at - from.at);
  return `color-mix(in srgb, ${from.color}, ${to.color} ${weight}%)`;
}

function waveColor(progress: number) {
  const tip = arcTipColor(progress);
  const accent =
    intakeAccents[Math.floor(Math.random() * intakeAccents.length)];
  return `color-mix(in srgb, ${tip}, var(--color-${accent}))`;
}

function ReportPulse({
  delay = 0,
  finale = false,
  onBirth,
}: {
  delay?: number;
  finale?: boolean;
  onBirth: (event: AnimationEvent<HTMLSpanElement>) => void;
}) {
  const spokes = finale ? 12 : 6;
  return (
    <span
      aria-hidden="true"
      className={motion.emission}
      data-finale={finale || undefined}
      style={{ "--pulse-delay": delay + "ms" } as CSSProperties}
    >
      <span
        className={motion.wave}
        onAnimationStart={onBirth}
        onAnimationIteration={onBirth}
      />
      <svg
        className={motion.sparks}
        viewBox="-80 -80 160 160"
        focusable="false"
      >
        {Array.from({ length: spokes }, (_, i) => (
          <g key={i} transform={`rotate(${(i * 360) / spokes})`}>
            <g
              className={motion.flight}
              style={{ "--drift": i % 2 ? "-4px" : "4px" } as CSSProperties}
            >
              <path className={motion.trail} d="M0 5 Q-1 1 0 -3" />
              {i % 2 === 0 ? (
                <path
                  className={motion.glint}
                  d="M0 -3 Q.5 -.5 2.5 0 Q.5 .5 0 3 Q-.5 .5 -2.5 0 Q-.5 -.5 0 -3Z"
                />
              ) : (
                <circle className={motion.glint} r="1.25" />
              )}
            </g>
          </g>
        ))}
      </svg>
    </span>
  );
}

export function SleepReportReview({
  source,
  initial,
  disabled,
  onApply,
  onDiscard,
  onPaste,
  onFile,
}: {
  source: ReportSource;
  initial: MorningSleepDraft;
  disabled: boolean;
  onApply: (values: MorningSleepDraft) => void;
  onDiscard: () => void;
  onPaste: () => void;
  onFile: (file: File) => void;
}) {
  const gradient = useId();
  const ring = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const launchPulse = (event: AnimationEvent<HTMLSpanElement>) => {
    const emission = event.currentTarget.parentElement;
    if (!emission) return;
    emission.style.color = waveColor(progress.current);
    emission.style.setProperty("--bearing", progress.current * 3.6 + "deg");
  };
  const number = useRef<HTMLOutputElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("enter");
  const [error, setError] = useState("");
  const [opening] = useState(initial);
  const [baseline, setBaseline] = useState(opening);
  const [values, setValues] = useState(opening);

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
      if (shown !== progress.current) {
        ring.current?.style.setProperty("--tip-color", arcTipColor(shown));
        progress.current = shown;
      }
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
        timer = window.setTimeout(
          () => setPhase("error"),
          reduced ? 0 : expandMs,
        );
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
            reduced ? 0 : expandMs,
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
        const converted = withSleepStageTotals({ ...opening, ...result });
        setBaseline(converted);
        setValues(converted);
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
  }, [source, opening]);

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
  if (phase === "review") {
    const validation = parseMorningSleepDraft(values);
    return (
      <div
        className={`${fields.fields} ${checkIn.form} ${motion.reveal}`}
        data-sleep-report-review
      >
        <SleepReadingSections
          id={gradient}
          value={values}
          onChange={setValues}
          disabled={disabled}
        />
        <SleepScoreSummary compact value={values} disabled={disabled} />
        <hr className={checkIn.sectionDivider} />
        {validation.error && (
          <p role="alert" className={styles.hint}>
            {validation.error}
          </p>
        )}
        <IntakePrimaryButton
          type="button"
          symbol={<MoonStar aria-hidden="true" />}
          secondaryText="Night filed"
          disabled={disabled || !!validation.error || !validation.value}
          data-sleep-apply
          onClick={() => onApply(values)}
        >
          Apply Readings
        </IntakePrimaryButton>
        <SaveStatusLine text="Apply to your morning draft. Save Check-In to keep it." />
        <DialogFooterNavigation>
          <div className="flex items-start gap-4">
            <button
              type="button"
              className={navigation.labeledControl}
              onClick={() => setValues(baseline)}
            >
              <span className={navigation.face}>
                <RotateCcw />
              </span>
              Reset edits
            </button>
            <button
              type="button"
              className={navigation.labeledControl}
              onClick={onDiscard}
            >
              <span className={navigation.face}>
                <Trash2 />
              </span>
              Discard report
            </button>
          </div>
        </DialogFooterNavigation>
        <p className={`${styles.hint} text-center`}>
          Reset restores the opening readings. Discard returns to your morning
          draft with its original values.
        </p>
      </div>
    );
  }
  return (
    <div className={motion.stage} data-phase={phase}>
      <div
        className={motion.dial}
        ref={ring}
        style={
          {
            "--entry-time": entryMs + "ms",
            "--tip-color": arcTipColor(0),
          } as CSSProperties
        }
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
          {phase !== "enter" &&
            [0, 1, 2].map((index) => (
              <ReportPulse
                key={index}
                delay={index * 500}
                onBirth={launchPulse}
              />
            ))}
          {(phase === "finish" || phase === "exit") && (
            <ReportPulse finale onBirth={launchPulse} />
          )}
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
                colorInterpolation="sRGB"
              >
                {arcStops.map((stop) => (
                  <stop key={stop.at} offset={stop.at} stopColor={stop.color} />
                ))}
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
            <RefreshCw aria-hidden="true" strokeWidth={2.7} />
          </div>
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
