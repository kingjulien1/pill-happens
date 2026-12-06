"use client";

import { CheckInRating, CheckInRatingsSection } from "./check-in-rating";
import {
  checkInRatingForSlider,
  EVENING_EFFORT_RATINGS,
} from "./lib/check-in-rating";
import {
  getEveningRatingComparison,
  type EveningRatingAnswers,
} from "./lib/evening-rating-comparison";
import { formatDay } from "@/lib/domain";
import type { DailyCheckIn } from "./lib/daily-check-in";
import styles from "./evening-day-ratings.module.css";

const ratings = [
  { key: "energy", label: "Energy", low: "Drained", high: "Charged" },
  { key: "stress", label: "Stress", low: "At ease", high: "Overloaded" },
  ...EVENING_EFFORT_RATINGS,
] as const;

type RatingKey = (typeof ratings)[number]["key"];

function signed(value: number) {
  if (value > 0) return `+${value}`;
  return value < 0 ? `−${Math.abs(value)}` : "0";
}

export function EveningDayRatings({
  id,
  day,
  checkIns,
  disabled,
  onChange,
  ...answers
}: EveningRatingAnswers & {
  id: string;
  day: string;
  checkIns?: readonly DailyCheckIn[];
  disabled: boolean;
  onChange: (field: RatingKey, value: number | null) => void;
}) {
  const comparison = getEveningRatingComparison(day, answers, checkIns);
  const compared = ratings.filter(({ key }) => comparison[key] != null);
  const answered = ratings.filter(({ key }) => answers[key] != null).length;
  return (
    <CheckInRatingsSection
      period="evening"
      headingId={`${id}-heading`}
      title="What Today Cost"
      detail={`${answered}/${ratings.length} rated`}
      description="How much did today ask of your mind and body? Rate your energy, stress and effort. Leave any slider blank, or tap its score to clear it."
      footer={
        comparison.previousDay &&
        compared.length > 0 && (
          <div
            className={styles.comparison}
            aria-label="Rating changes in points"
            role="group"
          >
            <span>
              Change since{" "}
              <time dateTime={comparison.previousDay}>
                {formatDay(comparison.previousDay, {
                  weekday: undefined,
                  month: "short",
                })}
              </time>
            </span>
            {compared.map(({ key, label }) => (
              <span key={key}>
                {label} <strong>{signed(comparison[key]!)}</strong>
              </span>
            ))}
          </div>
        )
      }
    >
      {ratings.map(({ key, label, low, high }) => {
        const value = answers[key] ?? null;
        const scale =
          key === "energy" || key === "stress"
            ? (answers[`${key}Scale`] ?? 5)
            : 10;
        return (
          <CheckInRating
            key={key}
            id={`${id}-${key}`}
            name={key}
            label={label}
            value={checkInRatingForSlider(value, scale)}
            low={low}
            high={high}
            disabled={disabled}
            onChange={(next) => onChange(key, next)}
            description={
              scale === 5 && value !== null
                ? `Previously rated ${value} of 5. Move the slider to choose a new rating.`
                : undefined
            }
          />
        );
      })}
    </CheckInRatingsSection>
  );
}
