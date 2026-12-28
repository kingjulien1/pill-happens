import { formatDay, type Intake } from "@/lib/domain";
import styles from "./day-register.module.css";

import { countRegisterPeriods } from "./lib/day-register";

const periods = ["06–12", "12–18", "18–00", "00–06"];

/** Bin only entries already selected by the journal's tracking-day index.
 * A bar represents the number of records, never dose, potency, or a target. */
export function DayRegister({
  entries,
  day,
  timezone,
}: {
  entries: Intake[];
  day: string;
  timezone: string;
}) {
  const counts = countRegisterPeriods(entries, timezone);
  const peak = Math.max(1, ...counts);
  return (
    <section className={styles.register} aria-labelledby="register-title">
      <div className={styles.lead}>
        <div>
          <h2 id="register-title">Daily log</h2>
          <p>
            {formatDay(day, {
              weekday: undefined,
              month: "short",
              day: "numeric",
            })}{" "}
            · Recorded intakes
          </p>
        </div>
        <a
          href="#logged-intakes"
          aria-label={`Jump to ${entries.length} recorded intakes`}
        >
          {entries.length}
        </a>
      </div>
      <ul className={styles.periods} aria-label="Intakes by local time">
        {counts.map((count, i) => (
          <li key={periods[i]}>
            <span className={styles.bar} aria-hidden="true">
              <i style={{ width: (100 * count) / peak + "%" }} />
            </span>
            <span>{periods[i]}</span>
            <b>
              {count}
              <span className="sr-only"> intakes</span>
            </b>
          </li>
        ))}
      </ul>
    </section>
  );
}
