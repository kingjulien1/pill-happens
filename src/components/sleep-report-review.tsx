"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from "react";
import { RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { reportLabels } from "@/lib/sleep-cycle-report";
import {
  parseMorningSleepDraft,
  withSleepStageTotals,
  type MorningSleepDraft,
  type SleepReportDraft,
} from "@/lib/morning-sleep";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { IntakeLaunchButton } from "./intake-launch-button";
import { DraftStatus } from "./journal-drafts";
import type { DraftStorageStatus } from "@/lib/journal-drafts";
import navigation from "./dialog-footer-navigation.module.css";
import fields from "./morning-sleep-fields.module.css";
import checkIn from "./daily-check-in.module.css";
import { SleepReportRecovery } from "./sleep-report-recovery";
import styles from "./sleep-cycle-import.module.css";
import motion from "./sleep-report-review.module.css";

export type ReportSource =
  | { retry?: boolean; image: () => Promise<File | null> }
  | { resume: true; retry?: never };
type Phase =
  "enter" | "scan" | "complete" | "unfold" | "review" | "interrupted" | "error";
const keys = Object.keys(reportLabels);
const entryMs = 500;
const expandMs = 580;
const completionHoldMs = 150;
const unfoldMs = 980;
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

export function ReportPulse({
  delay = 0,
  onBirth,
}: {
  delay?: number;
  onBirth: (event: AnimationEvent<HTMLSpanElement>) => void;
}) {
  const spokes = 6;
  return (
    <span
      aria-hidden="true"
      className={motion.emission}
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

// Each quarter of the dial straightens into the next part of the printed trace.
// Matching cubic segments let WebKit and Chromium interpolate the same shape.
const traceSegments = [
  ["M16 80 C16 45 45 16 80 16", "M39 87 C45 87 49 87 54 87", "sky-300"],
  ["M80 16 C115 16 144 45 144 80", "M54 87 C59 87 59 65 65 65", "indigo-400"],
  [
    "M144 80 C144 115 115 144 80 144",
    "M65 65 C72 65 71 96 81 96",
    "fuchsia-400",
  ],
  ["M80 144 C45 144 16 115 16 80", "M81 96 C91 96 90 76 101 76", "pink-400"],
] as const;

export function ReportUnfold() {
  return (
    <svg
      className={motion.print}
      viewBox="0 0 160 160"
      aria-hidden="true"
      focusable="false"
    >
      <g className={motion.paper}>
        <path d="M37 24 H98 L120 46 V135 H37 Q31 135 31 129 V30 Q31 24 37 24Z" />
        <path className={motion.crease} d="M98 24 V42 Q98 46 102 46 H120" />
      </g>
      <g className={motion.printLines} fill="none" strokeLinecap="round">
        <path d="M42 43h28 M42 51h15 M42 111h60 M42 119h38" />
      </g>
      <g className={motion.trace} fill="none" strokeLinecap="round">
        {traceSegments.map(([arc, line, color]) => (
          <path key={color} d={arc} stroke={`var(--color-${color})`}>
            <animate
              attributeName="d"
              from={arc}
              to={line}
              dur="0.55s"
              fill="freeze"
              calcMode="spline"
              keyTimes="0;1"
              keySplines=".54 0 .12 1"
            />
          </path>
        ))}
      </g>
      <path className={motion.inkCheck} pathLength="1" d="m99 57 4 4 9-10" />
    </svg>
  );
}

export function SleepReportReview({
  source,
  initial,
  draft,
  storageStatus,
  onDraft,
  onClose,
  disabled,
  onApply,
  onDiscard,
  onPaste,
  onFile,
}: {
  source: ReportSource;
  initial: MorningSleepDraft;
  draft: SleepReportDraft | undefined;
  storageStatus: DraftStorageStatus;
  onDraft: (draft: SleepReportDraft) => void;
  onClose: () => void;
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
  const [phase, setPhase] = useState<Phase>(
    "resume" in source ? "review" : "enter",
  );
  const [error, setError] = useState("");
  const [opening] = useState(initial);
  const baseline = draft?.baseline ?? opening;
  const values = draft?.values ?? opening;
  const saveConverted = useEffectEvent((converted: MorningSleepDraft) => {
    onDraft({ baseline: converted, values: converted });
  });
  const edit = (values: MorningSleepDraft) => onDraft({ baseline, values });

  useEffect(() => {
    if (!("image" in source)) return;
    const { image } = source;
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
      setPhase("complete");
      timer = window.setTimeout(() => {
        if (reduced) {
          setPhase("review");
          return;
        }
        setPhase("unfold");
        timer = window.setTimeout(() => setPhase("review"), unfoldMs);
      }, completionHoldMs);
    };
    async function scan() {
      setPhase("scan");
      frame = requestAnimationFrame(paint);
      try {
        const file = await image();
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
        saveConverted(converted);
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
        onBack={onClose}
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
          onChange={edit}
          disabled={disabled}
        />
        <SleepScoreSummary compact value={values} disabled={disabled} />
        <hr className={`${checkIn.sectionDivider} ${motion.applyDivider}`} />
        {validation.error && (
          <p role="alert" className={styles.hint}>
            {validation.error}
          </p>
        )}
        <IntakeLaunchButton
          action="report"
          face="#93c5fd"
          disabled={disabled || !!validation.error || !validation.value}
          onClick={() => onApply(values)}
        />
        <DraftStatus
          hasDraft={!!draft}
          restored={"resume" in source}
          status={storageStatus}
          copy={{
            idle: "Apply to your morning draft. Save Check-In to keep it.",
          }}
        />
        <DialogFooterNavigation>
          <div className="flex items-start gap-4">
            <button
              type="button"
              className={navigation.labeledControl}
              onClick={() => edit(baseline)}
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
          Reset edits restores the imported readings. Close to keep this review
          for later, or discard it to leave your morning check-in as it is.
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
            "--unfold-time": unfoldMs + "ms",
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
          {(phase === "scan" || phase === "interrupted") &&
            [0, 1, 2].map((index) => (
              <ReportPulse
                key={index}
                delay={index * 500}
                onBirth={launchPulse}
              />
            ))}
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
        {phase === "unfold" && <ReportUnfold />}
      </div>
      <p role="status">
        {phase === "complete" || phase === "unfold"
          ? "Readings ready"
          : phase === "enter"
            ? "Opening report…"
            : "Reading your night…"}
      </p>
    </div>
  );
}
