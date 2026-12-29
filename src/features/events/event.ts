export const eventKinds = [
  "Panic attack",
  "Anxiety attack",
  "Depressive episode",
  "Other event",
] as const;
export type EventKind = (typeof eventKinds)[number];
export const observations = [
  "Racing thoughts",
  "Body tension",
  "Racing heart",
  "Feeling overwhelmed",
  "Low mood",
  "Low energy",
  "Feeling disconnected",
  "Trouble focusing",
  "Restlessness",
  "Tearfulness",
] as const;

export const eventRatings = [
  { key: "intensity", label: "Peak intensity", low: "Barely noticeable", high: "Most intense" },
  { key: "disruption", label: "Disruption", low: "Kept my rhythm", high: "Had to stop" },
  { key: "supportLevel", label: "Support available", low: "On my own", high: "Fully supported" },
] as const;

export type EventFields = {
  kind: EventKind;
  optionId?: string;
  day: string;
  time: string;
  intensity: number | null;
  disruption?: number | null;
  supportLevel?: number | null;
  durationMinutes: number | null;
  ongoing: boolean;
  source: "direct" | "notes";
  title: string;
  observations: string[];
  context: string;
  impact: string;
  support: string;
  followUp: string;
  note: string;
};
export type JournalEvent = EventFields & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export function newEvent(
  localNow: string,
  source: EventFields["source"],
): EventFields {
  return {
    kind: "Other event",
    day: source === "notes" ? "" : localNow.slice(0, 10),
    time: source === "notes" ? "" : localNow.slice(11, 16),
    source,
    intensity: null,
    durationMinutes: null,
    ongoing: false,
    title: "",
    observations: [],
    context: "",
    impact: "",
    support: "",
    followUp: "",
    note: "",
  };
}

export function durationLabel(minutes: number) {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  return [
    days && `${days}d`,
    hours && `${hours}h`,
    minutes % 60 && `${minutes % 60}m`,
  ]
    .filter(Boolean)
    .join(" ");
}

export function chronological(a: JournalEvent, b: JournalEvent) {
  return (
    b.day.localeCompare(a.day) ||
    b.time.localeCompare(a.time) ||
    b.createdAt.localeCompare(a.createdAt)
  );
}
