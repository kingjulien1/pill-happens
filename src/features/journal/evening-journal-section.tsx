import {
  checkInForDay,
  dailyMoodById,
  type DailyCheckIn,
} from "@/features/check-ins/lib/daily-check-in";
import { ReflectionMarkdown } from "./reflection-markdown";

/** Render saved evening answers separately from the editable journal document. */
export function EveningJournalSection({
  day,
  records,
}: {
  day: string;
  records?: DailyCheckIn[];
}) {
  const entry = checkInForDay(records, day, "evening");
  if (!entry) return null;
  const lines: string[] = [];
  const item = (label: string, value: string) =>
    lines.push(`- **${label}** · ${value}`);
  if (entry.moods.length)
    item(
      "Mood",
      entry.moods.map((m) => dailyMoodById(m)?.label ?? m).join(", "),
    );
  if (entry.energy != null)
    item("Energy", `${entry.energy}/${entry.energyScale ?? 5}`);
  if (entry.stress != null)
    item("Stress", `${entry.stress}/${entry.stressScale ?? 5}`);
  if (entry.mentalEffort != null)
    item("Mental effort", `${entry.mentalEffort}/10`);
  if (entry.physicalEffort != null)
    item("Physical effort", `${entry.physicalEffort}/10`);
  if (entry.bedtime) item("Planned bedtime", entry.bedtime);
  if (entry.sleepHours != null) item("Sleep", `${entry.sleepHours} h`);
  if (entry.helped?.trim()) lines.push("\n### Worth a repeat\n", entry.helped);
  return lines.length ? (
    <section
      aria-label="Evening check-in"
      className="mt-6 border-t border-border pt-4"
    >
      <ReflectionMarkdown
        day={day}
        value={`## Evening Check-In\n\n${lines.join("\n")}`}
      />
    </section>
  ) : null;
}
