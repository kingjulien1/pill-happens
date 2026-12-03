"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { RefreshCw } from "lucide-react";
import { ReportPulse, ReportUnfold } from "./sleep-report-review";
import motion from "./sleep-report-review.module.css";
import styles from "./goal-day-loading.module.css";

/** A short, deliberately paced transition between selected tracking days. */
export function GoalDayLoading({ onComplete }: { onComplete: () => void }) {
  const gradient = useId();
  const dial = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLOutputElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [phase, setPhase] = useState<"enter" | "scan" | "complete" | "unfold">("enter");
  const complete = useEffectEvent(onComplete);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const timer = window.setTimeout(() => complete(), 200);
      return () => clearTimeout(timer);
    }
    let frame = 0;
    let endTimer = 0;
    let start = 0;
    let last = 0;
    let angle = 0;
    const entryTimer = window.setTimeout(() => {
      setPhase("scan");
      const tick = (time: number) => {
        start ||= time;
        const t = Math.min((time - start) / 3600, 1);
        // A gentle start and finish with three small, continuous changes of pace.
        const eased = t * t * (3 - 2 * t);
        const amount = Math.min(100, Math.max(0, 100 * (eased - 0.012 * Math.sin(eased * 6 * Math.PI))));
        const speed = last ? Math.max(0, amount - progress.current) / Math.max(1, time - last) : 0;
        angle += (time - (last || time)) * (0.12 + speed * 4);
        last = time;
        progress.current = amount;
        dial.current?.style.setProperty("--offset", String(100 - amount));
        dial.current?.style.setProperty("--filled", amount > 0 ? "1" : "0");
        dial.current?.style.setProperty("--angle", angle + "deg");
        dial.current?.style.setProperty("--tip-color", `color-mix(in srgb, var(--color-violet-400), var(--color-sky-300) ${amount}%)`);
        if (value.current) value.current.textContent = String(Math.floor(amount));
        gauge.current?.setAttribute("aria-valuenow", String(Math.floor(amount)));
        if (t < 1) frame = requestAnimationFrame(tick);
        else {
          setPhase("complete");
          endTimer = window.setTimeout(() => {
            setPhase("unfold");
            endTimer = window.setTimeout(() => complete(), 980);
          }, 150);
        }
      };
      frame = requestAnimationFrame(tick);
    }, 500);
    return () => { clearTimeout(entryTimer); clearTimeout(endTimer); cancelAnimationFrame(frame); };
  }, []);

  const launch = (event: AnimationEvent<HTMLSpanElement>) => {
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    parent.style.color = `color-mix(in srgb, var(--color-violet-400), var(--color-sky-300) ${progress.current}%)`;
    parent.style.setProperty("--bearing", progress.current * 3.6 + "deg");
  };
  return (
    <div className={`${motion.stage} ${styles.stage}`} data-phase={phase}>
      <div className={motion.dial} ref={dial} style={{ "--entry-time": "500ms", "--unfold-time": "980ms", "--tip-color": "var(--color-violet-400)" } as CSSProperties}>
        <div className={motion.gauge} ref={gauge} role="progressbar" aria-label="Preparing selected day" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
          {phase === "scan" && [0, 1, 2].map((index) => <ReportPulse key={index} delay={index * 500} onBirth={launch} />)}
          <svg className={motion.scene} viewBox="0 0 160 160" aria-hidden="true">
            <defs><linearGradient id={gradient} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="var(--color-violet-400)" /><stop offset=".5" stopColor="var(--color-indigo-400)" /><stop offset="1" stopColor="var(--color-sky-300)" /></linearGradient></defs>
            <circle className={motion.track} cx="80" cy="80" r="64" />
            <g stroke={`url(#${gradient})`} transform="rotate(-90 80 80)"><circle className={motion.glow} cx="80" cy="80" r="64" pathLength="100" /><circle className={motion.arc} cx="80" cy="80" r="64" pathLength="100" /></g>
          </svg>
          <div className={motion.value} aria-hidden="true"><output ref={value}>0</output><small>%</small></div>
          <div className={motion.hub}><RefreshCw aria-hidden="true" strokeWidth={2.7} /></div>
        </div>
        {phase === "unfold" && <ReportUnfold />}
      </div>
      <p role="status">{phase === "complete" || phase === "unfold" ? "Day ready" : "Preparing your day…"}</p>
    </div>
  );
}
