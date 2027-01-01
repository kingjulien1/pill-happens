"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  ScanLine,
} from "lucide-react";
import { getMedicationType } from "../lib/medication-types";
import { formatDay, formatDose, type Medication } from "@/lib/domain";
import { weekForMedication, type IndexWeek } from "./index-readings";
import type { mountOpticalReader } from "./optical-reader-scene";
import s from "./medication-index.module.css";

function ReaderGlass({
  week,
  selected,
}: {
  week: IndexWeek;
  selected: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountOpticalReader> | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef({ week, selected });
  useEffect(() => {
    latest.current = { week, selected };
    scene.current?.update(
      week.map((d) => d.count),
      selected,
    );
  }, [week, selected]);
  useEffect(() => {
    const el = canvas.current!;
    let disposed = false;
    const release = () => {
      scene.current?.dispose();
      scene.current = null;
    };
    const lost = () => {
      release();
      setReady(false);
    };
    el.addEventListener("webglcontextlost", lost);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void import("./optical-reader-scene")
        .then(({ mountOpticalReader }) => {
          if (disposed) return;
          scene.current = mountOpticalReader(el);
          scene.current.update(
            latest.current.week.map((d) => d.count),
            latest.current.selected,
          );
          setReady(true);
        })
        .catch(() => {
          release();
        });
    });
    observer.observe(el);
    return () => {
      disposed = true;
      observer.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      release();
    };
  }, []);
  const peak = Math.max(1, ...week.map((d) => d.count));
  return (
    <div className={s.glass} aria-hidden="true">
      {!ready && (
        <div className={s.still}>
          {week.map((d, i) => (
            <i
              key={d.day}
              data-empty={d.count === 0 || undefined}
              data-picked={i === selected}
              style={{ "--level": d.count / peak } as CSSProperties}
            />
          ))}
        </div>
      )}
      <canvas ref={canvas} data-painted={ready || undefined} />
    </div>
  );
}

export function ActivityReader({
  week: fullWeek,
  medication,
  headingRef,
  onReturn,
}: {
  week: IndexWeek;
  medication?: Medication;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onReturn: () => void;
}) {
  const id = medication?.id;
  const week = useMemo(
    () => (id ? weekForMedication(fullWeek, id) : fullWeek),
    [fullWeek, id],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const found = week.findIndex((d) => d.day === picked);
  const selected = found < 0 ? 6 : found,
    current = week[selected];
  const breakdown = [...current.preparations.entries()].sort(
    (a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name),
  );
  const total = week.reduce((n, d) => n + d.count, 0);
  return (
    <section className={s.reader} aria-label="Seven-day intake activity">
      <div className={s.readerHead}>
        <div>
          <span className={s.kicker}>
            <ScanLine size={14} aria-hidden /> Last 7 tracking days
          </span>
          <h2 tabIndex={-1} ref={headingRef}>
            {medication ? medication.name : "Activity reader"}
          </h2>
          {medication && (
            <p className={s.scope}>
              {formatDose(medication.strengthMg)} mg ·{" "}
              {getMedicationType(medication.form).label}
            </p>
          )}
        </div>
        <span className={s.weekTotal}>
          <strong>{total.toLocaleString("en")}</strong>{" "}
          {total === 1 ? "log" : "logs"}
        </span>
      </div>
      <div className={s.instrument}>
        <ReaderGlass week={week} selected={selected} />
        <div
          className={s.dayKeys}
          role="group"
          aria-label="Inspect a tracking day"
        >
          {week.map((d, i) => (
            <button
              type="button"
              key={d.day}
              aria-pressed={i === selected}
              aria-label={
                formatDay(d.day) +
                ", " +
                d.count +
                (d.count === 1 ? " log" : " logs")
              }
              onClick={() => {
                setPicked(d.day);
                setExpanded(true);
              }}
            >
              <span>
                {i === 6
                  ? "Today"
                  : formatDay(d.day, {
                      weekday: "short",
                      day: undefined,
                      month: undefined,
                    })}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={s.readout}>
        <div>
          <time dateTime={current.day}>
            {formatDay(current.day, { weekday: undefined, month: "short" })}
          </time>
          <span aria-hidden> · </span>
          <span aria-live="polite">
            {current.count === 0
              ? "No logs"
              : current.count + (current.count === 1 ? " log" : " logs")}
          </span>
        </div>
        {breakdown.length > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {medication ? "Log details" : "By medication"}{" "}
            <ChevronDown size={13} aria-hidden />
          </button>
        )}
      </div>
      {expanded && breakdown.length > 0 && (
        <div className={s.breakdown}>
          <ul>
            {breakdown.map(([id, r]) => (
              <li key={id}>
                <span>
                  {r.name}{" "}
                  <small>
                    {formatDose(r.strength)} mg
                    {r.form && " · " + getMedicationType(r.form).label}
                  </small>
                </span>
                <b>{r.count}</b>
              </li>
            ))}
          </ul>
          <Link href={"/history/" + current.day}>
            Open day log <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
      {medication && (
        <button type="button" className={s.return} onClick={onReturn}>
          <ArrowDownLeft size={14} aria-hidden /> Back to index
        </button>
      )}
    </section>
  );
}
