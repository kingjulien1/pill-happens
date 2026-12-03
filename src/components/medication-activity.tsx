"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers2,
  LibraryBig,
  List,
  Sun,
  Sunrise,
  Sunset,
  Moon,
} from "lucide-react";
import {
  formatDay,
  formatDose,
  shiftDayKey,
  type AppData,
  type Intake,
} from "@/lib/domain";
import {
  getMedicationCategories,
  MEDICATION_CATEGORIES,
} from "@/lib/medication-categories";
import {
  indexMedicationActivity,
  medicationActivityWindow,
} from "@/lib/medication-activity";
import { shortGoalDate } from "@/lib/goal-progress";
import { DialogSubsectionHeader } from "./check-in-section";
import { IntakeHistoryPlot } from "./intake-history-plot";
import { MedicationCategoryIcon } from "./medication-category-icon";
import dashboard from "./goals-page.module.css";
import styles from "./medication-activity.module.css";

const bands = [
  { label: "06–12", icon: Sunrise },
  { label: "12–18", icon: Sun },
  { label: "18–00", icon: Sunset },
  { label: "00–06", icon: Moon },
];

export function MedicationActivity({
  entries,
  timezone,
  today,
  medicationId,
  medications,
}: {
  entries: readonly Intake[];
  medications: AppData["medications"];
  timezone: string;
  today: string;
  medicationId?: string;
}) {
  const heading = useId();
  const [length, setLength] = useState(14);
  const [endDay, setEndDay] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [measure, setMeasure] = useState<"mg" | "intakes">("intakes");
  const unit = medicationId ? measure : "intakes";
  const end = endDay && endDay < today ? endDay : today;
  const index = useMemo(
    () => indexMedicationActivity(entries, timezone, medicationId),
    [entries, timezone, medicationId],
  );
  const recorded = useMemo(
    () =>
      Array.from(index.keys())
        .filter((d) => d <= today)
        .sort(),
    [index, today],
  );
  const stats = useMemo(
    () => medicationActivityWindow(index, end, length),
    [index, end, length],
  );
  const ranked = useMemo(() => {
    const names = new Map(medications.map((m) => [m.id, m.name]));
    return Array.from(stats.byMedication, ([id, count]) => ({
      id,
      count,
      name: names.get(id),
    })).sort(
      (a, b) =>
        b.count - a.count || (a.name ?? a.id).localeCompare(b.name ?? b.id),
    );
  }, [medications, stats]);
  const days = stats.days.map((d) => ({
    ...d,
    total: unit === "mg" ? d.mg : d.count || null,
    limit: null,
  }));
  const selected = days.find((d) => d.day === picked) ?? days[days.length - 1];
  const earliest = recorded[0],
    latest = recorded.at(-1);
  function moveTo(day: string) {
    setEndDay(day);
    setPicked(null);
  }
  return (
    <section
      id="medication-activity"
      className={dashboard.chartPanel}
      aria-labelledby={heading}
    >
      <header className={dashboard.chartHead}>
        <div className={dashboard.sectionHeading}>
          <DialogSubsectionHeader
            headingId={heading}
            caption={
              <>
                <ChartNoAxesColumn /> Intake activity
              </>
            }
          />
        </div>
        {latest && (
          <div
            className={dashboard.ranges}
            role="group"
            aria-label="Activity period"
          >
            {[7, 14, 28].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={n === length}
                aria-label={n + " days"}
                onClick={() => setLength(n)}
              >
                {n}d
              </button>
            ))}
          </div>
        )}
      </header>
      {!latest ? (
        <p className={styles.hint}>
          Your first logged intake will start this chart.
        </p>
      ) : (
        <>
          <div className={dashboard.chartWindow}>
            <span>
              {shortGoalDate(days[0].day)} –{" "}
              {formatDay(end, {
                weekday: undefined,
                month: "short",
                year: "numeric",
              })}
            </span>
            <div>
              <button
                type="button"
                aria-label="Previous activity period"
                disabled={days[0].day <= earliest}
                onClick={() => moveTo(shiftDayKey(days[0].day, -1))}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Next activity period"
                disabled={end >= today}
                onClick={() => moveTo(shiftDayKey(end, length))}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <dl className={dashboard.stats}>
            <div>
              <dt>Logged intakes</dt>
              <dd>{stats.count}</dd>
            </div>
            <div>
              <dt>Days with logs</dt>
              <dd>
                {stats.loggedDays} <small>/ {length}</small>
              </dd>
            </div>
            <div>
              <dt>Previous {length} days</dt>
              <dd>
                {stats.priorCount}{" "}
                <small>{stats.priorCount === 1 ? "log" : "logs"}</small>
              </dd>
            </div>
          </dl>
          <div className={styles.plotHead}>
            <strong>
              {unit === "mg" ? "Daily logged amount" : "Intakes per day"}
            </strong>
            {medicationId && (
              <div
                className={dashboard.ranges}
                role="group"
                aria-label="Measure"
              >
                {(["intakes", "mg"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={unit === u}
                    onClick={() => setMeasure(u)}
                  >
                    {u === "mg" ? "mg" : "Intakes"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <IntakeHistoryPlot
            days={days}
            selected={selected}
            unit={unit}
            onSelect={setPicked}
          />
          <div className={dashboard.inspector} aria-live="polite">
            <div>
              <strong>
                {shortGoalDate(selected.day)}
                {selected.day === today ? " · Today" : ""}
              </strong>
              <span>
                {selected.count
                  ? selected.count +
                    " " +
                    (selected.count === 1 ? "intake" : "intakes") +
                    (medicationId
                      ? " · " + formatDose(selected.mg ?? 0) + " mg logged"
                      : "")
                  : "No intake logged"}
              </span>
            </div>
            <Link href={"/history/" + selected.day}>
              Day log <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className={styles.chronotype}>
            <div className={styles.plotHead}>
              <strong>
                <Clock3 /> Time of day
              </strong>
              <small>
                Local time · {stats.count} {stats.count === 1 ? "log" : "logs"}
              </small>
            </div>
            <div className={styles.bands}>
              {bands.map(({ label, icon: Icon }, i) => (
                <div key={label}>
                  <span>
                    <Icon />
                    {label}
                  </span>
                  <b>{stats.timeBands[i]}</b>
                  <i aria-hidden="true">
                    <i
                      style={{
                        width:
                          (stats.count
                            ? (100 * stats.timeBands[i]) / stats.count
                            : 0) + "%",
                      }}
                    />
                  </i>
                </div>
              ))}
            </div>
          </div>
          {stats.loggedMg !== null && (
            <div className={styles.periodDetail}>
              <strong>Amount over {length} days</strong>
              <p>
                <b>{formatDose(stats.loggedMg)} mg</b> logged ·{" "}
                <b>
                  {formatDose(
                    Number((stats.loggedMg / stats.count).toFixed(2)),
                  )}{" "}
                  mg
                </b>{" "}
                per recorded intake on average.
              </p>
            </div>
          )}
          {ranked.length > 0 && (
            <details className={styles.contributions}>
              <summary>
                <span>Intakes by medication</span>
                <small>{ranked.length} recorded</small>
                <ChevronRight />
              </summary>
              <ul>
                {ranked.map((m) => (
                  <li key={m.id}>
                    {m.name ? (
                      <Link href={"/medications/" + encodeURIComponent(m.id)}>
                        {m.name}
                        <ArrowUpRight />
                      </Link>
                    ) : (
                      <span>Former medication</span>
                    )}
                    <i aria-hidden="true">
                      <i
                        style={{ width: (100 * m.count) / stats.count + "%" }}
                      />
                    </i>
                    <b>{m.count}</b>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <footer className={styles.periodNote}>
            <span>Tracking days start at 06:00.</span>
            {latest < days[0].day && (
              <button type="button" onClick={() => moveTo(latest)}>
                Latest logged day <ChevronRight />
              </button>
            )}
            {end < today && (
              <button type="button" onClick={() => moveTo(today)}>
                Back to today <ChevronRight />
              </button>
            )}
          </footer>
        </>
      )}
    </section>
  );
}

export function MedicationLibraryOverview({ data }: { data: AppData }) {
  const groups = useMemo(() => {
    const totals = new Map<string, number>();
    for (const med of data.medications) {
      for (const category of getMedicationCategories(med))
        totals.set(category, (totals.get(category) ?? 0) + 1);
    }
    return MEDICATION_CATEGORIES.filter((c) => totals.has(c.value))
      .map((c) => ({ ...c, count: totals.get(c.value)! }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [data.medications]);
  return (
    <div className={styles.libraryHero}>
      <div className={styles.libraryTop}>
        <div>
          <span>
            <LibraryBig /> All-time history
          </span>
          <strong>
            {data.intakes.length}{" "}
            <small>
              logged {data.intakes.length === 1 ? "intake" : "intakes"}
            </small>
          </strong>
        </div>
        <a href="#medication-activity" className={styles.chartJump}>
          <ChartNoAxesColumn /> Activity <ArrowUpRight />
        </a>
      </div>
      {groups.length > 0 && (
        <details className={styles.directory}>
          <summary>
            <Layers2 /> Browse by class <span>{groups.length}</span>
            <ChevronRight />
          </summary>
          <div>
            {groups.map((c) => (
              <Link key={c.value} href={"/medications/categories/" + c.value}>
                <MedicationCategoryIcon category={c.value} />
                <strong>{c.label}</strong>
                <small>
                  {c.count} {c.count === 1 ? "medication" : "medications"}
                </small>
                <ChevronRight />
              </Link>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function MedicationSectionLinks({
  members = false,
}: {
  members?: boolean;
}) {
  return (
    <nav className={styles.sectionLinks} aria-label="On this page">
      <a href="#medication-activity">
        <ChartNoAxesColumn /> Activity
      </a>
      <a href={members ? "#class-medications" : "#recorded-amounts"}>
        <List />
        {members ? "Medications" : "Recorded amounts"}
      </a>
    </nav>
  );
}
