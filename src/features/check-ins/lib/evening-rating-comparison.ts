import { getCheckInPeriod, type DailyCheckIn } from "./daily-check-in";
import {
  checkInRatingForSlider,
  EVENING_EFFORT_RATINGS,
  type CheckInRatingScale,
} from "./check-in-rating";
import { isValidDayKey } from "@/lib/domain";

export type EveningRatingAnswers = Pick<
  DailyCheckIn,
  | "energy"
  | "stress"
  | "energyScale"
  | "stressScale"
  | "mentalEffort"
  | "physicalEffort"
>;
type RatedCheckIn = EveningRatingAnswers & Pick<DailyCheckIn, "day" | "period">;

function difference(
  current: number | null,
  before: number | null,
  currentScale?: CheckInRatingScale,
  beforeScale?: CheckInRatingScale,
) {
  const displayedCurrent = checkInRatingForSlider(current, currentScale);
  const displayedBefore = checkInRatingForSlider(before, beforeScale);
  return displayedCurrent === null || displayedBefore === null
    ? null
    : displayedCurrent - displayedBefore;
}

/** Compare on the displayed 1–10 scale against a single earlier evening. */
export function getEveningRatingComparison(
  day: string,
  current: EveningRatingAnswers,
  checkIns: readonly RatedCheckIn[] = [],
) {
  const previous = checkIns
    .filter(
      (entry) =>
        isValidDayKey(entry.day) &&
        entry.day < day &&
        getCheckInPeriod(entry) === "evening" &&
        (checkInRatingForSlider(entry.energy, entry.energyScale) !== null ||
          checkInRatingForSlider(entry.stress, entry.stressScale) !== null ||
          EVENING_EFFORT_RATINGS.some(
            ({ key }) =>
              checkInRatingForSlider(entry[key] ?? null, 10) !== null,
          )),
    )
    .sort((left, right) => right.day.localeCompare(left.day))[0];
  return {
    previousDay: previous?.day ?? null,
    mentalEffort: difference(
      current.mentalEffort ?? null,
      previous?.mentalEffort ?? null,
      10,
      10,
    ),
    physicalEffort: difference(
      current.physicalEffort ?? null,
      previous?.physicalEffort ?? null,
      10,
      10,
    ),
    energy: previous
      ? difference(
          current.energy,
          previous.energy,
          current.energyScale,
          previous.energyScale,
        )
      : null,
    stress: previous
      ? difference(
          current.stress,
          previous.stress,
          current.stressScale,
          previous.stressScale,
        )
      : null,
  };
}
