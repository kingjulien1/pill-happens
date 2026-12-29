import type { EventFields, EventKind, JournalEvent } from "./event";

/** Keys are stored in journal records. Labels, search terms and artwork can evolve independently. */
const sections = [
  [
    "Mind & feelings",
    "orchid",
    [
      ["panic", "Panic attack", "pulse", "fear sudden panic"],
      ["anxiety", "Anxiety attack", "wind", "worry anxious"],
      ["depression", "Depressive episode", "rain", "low mood sadness"],
      ["overwhelm", "Feeling overwhelmed", "waves", "overload"],
      ["grief", "A wave of grief", "rain", "loss mourning"],
      ["anger", "An angry moment", "flame", "frustration temper"],
      ["relief", "A moment of relief", "wind", "release calm"],
      ["joy", "Unexpected joy", "sun", "happy delighted"],
      ["lonely", "Feeling lonely", "moon", "isolated"],
      ["grounding", "Grounding practice", "leaf", "senses mindfulness"],
      ["boundary", "Set a boundary", "flag", "said no"],
      [
        "breakthrough",
        "A personal breakthrough",
        "spark",
        "insight reflection",
      ],
    ],
  ],
  [
    "Body & health",
    "lagoon",
    [
      ["headache", "Headache", "pulse", "migraine head pain"],
      ["pain", "Pain flare", "bolt", "soreness"],
      ["fatigue", "Unusual fatigue", "moon", "tired exhaustion"],
      ["illness", "Feeling ill", "thermo", "sick fever"],
      ["injury", "An injury", "health", "hurt accident"],
      ["dizzy", "A dizzy spell", "wind", "lightheaded"],
      ["appointment", "Health appointment", "calendar", "doctor clinic"],
      ["therapy", "Therapy session", "chat", "counselling therapist"],
      ["test", "Medical test", "health", "lab bloodwork"],
      ["recovery", "Recovery milestone", "leaf", "healing"],
    ],
  ],
  [
    "Sleep & rest",
    "dusk",
    [
      ["insomnia", "Difficulty falling asleep", "moon", "insomnia awake"],
      ["wake", "Interrupted sleep", "bolt", "woke waking"],
      ["nightmare", "Nightmare", "rain", "bad dream"],
      ["dream", "Memorable dream", "spark", "lucid"],
      ["nap", "Daytime nap", "bed", "siesta"],
      ["rested", "Restful night", "sun", "slept well"],
      ["nightshift", "Overnight shift", "moon", "night work"],
      ["sleep-routine", "Changed bedtime routine", "bed", "schedule sleep"],
    ],
  ],
  [
    "Medication & care",
    "lagoon",
    [
      ["start-med", "Started a medication", "pill", "new prescription"],
      ["stop-med", "Stopped a medication", "pill", "discontinued"],
      ["dose-change", "Dose changed", "sliders", "dosage adjustment"],
      ["missed-dose", "Missed a dose", "clock", "forgot medication"],
      ["refill", "Prescription refill", "bag", "pharmacy pickup"],
      ["med-concern", "Medication concern", "chat", "side effect question"],
      ["care-plan", "Care plan review", "book", "treatment follow up"],
      ["caregiver", "Gave or received care", "heart", "carer support"],
    ],
  ],
  [
    "People & home",
    "rose",
    [
      ["friend", "Time with a friend", "chat", "catch up visit"],
      ["family", "Family gathering", "home", "relatives reunion"],
      ["date", "A date", "heart", "romance dating"],
      ["conflict", "An argument", "bolt", "conflict disagreement"],
      ["reconcile", "Made amends", "heart", "apology reconciliation"],
      ["breakup", "Relationship ended", "rain", "breakup separation"],
      ["new-friend", "Met someone new", "spark", "friendship introduction"],
      ["ask-help", "Asked for support", "chat", "reached out"],
      ["celebration", "A celebration", "gift", "birthday party"],
      ["bereavement", "Lost someone close", "leaf", "bereavement death"],
      ["pet", "Time with a pet", "paw", "dog cat"],
      ["move", "Moved home", "home", "relocation apartment"],
    ],
  ],
  [
    "Work & study",
    "amber",
    [
      ["exam", "Sat an exam", "book", "test assessment"],
      ["result", "Received results", "flag", "grade marks"],
      ["interview", "Job interview", "bag", "hiring"],
      ["new-job", "Started a job", "bag", "first day"],
      ["lost-job", "Left a job", "door", "resigned layoff"],
      ["deadline", "Met a deadline", "flag", "submitted assignment"],
      ["missed-deadline", "Missed a deadline", "clock", "late submission"],
      ["deep-work", "Focused work session", "target", "flow productivity"],
      ["presentation", "Gave a presentation", "chat", "talk speech"],
      ["feedback", "Received feedback", "book", "review critique"],
      ["class", "Started a course", "book", "university class"],
      ["graduate", "Graduation", "flag", "degree qualification"],
    ],
  ],
  [
    "Movement & outdoors",
    "fern",
    [
      ["walk", "Went for a walk", "foot", "stroll steps"],
      ["run", "Went for a run", "foot", "jog running"],
      ["strength", "Strength training", "weight", "gym weights"],
      ["swim", "Went swimming", "waves", "pool"],
      ["cycle", "Bike ride", "bike", "cycling commute"],
      ["stretch", "Stretching or yoga", "leaf", "mobility"],
      ["team-sport", "Team sport", "target", "game match"],
      ["hike", "A hike", "mountain", "trail trek"],
      ["nature", "Time in nature", "tree", "park forest"],
      ["personal-best", "A personal best", "flag", "record achievement"],
    ],
  ],
  [
    "Food & routines",
    "amber",
    [
      ["meal", "Shared a meal", "meal", "dinner lunch"],
      ["cook", "Cooked something new", "meal", "recipe"],
      ["missed-meal", "Missed a meal", "clock", "skipped eating"],
      ["appetite", "Change in appetite", "meal", "hunger"],
      ["caffeine", "Change in caffeine", "cup", "coffee tea"],
      ["hydration", "Hydration milestone", "drop", "water fluids"],
      ["new-habit", "Started a habit", "repeat", "routine"],
      ["reset-day", "Took a rest day", "leaf", "pause reset"],
    ],
  ],
  [
    "Arts & leisure",
    "orchid",
    [
      ["concert", "Live music", "music", "gig concert"],
      ["create", "Made something", "brush", "craft painting art"],
      ["rehearsal", "Practice or rehearsal", "music", "instrument performance"],
      ["reading", "Finished a book", "book", "reading novel"],
      ["film", "A film or show", "film", "cinema theatre"],
      ["game", "Game night", "game", "gaming boardgame"],
      ["gardening", "Gardening", "leaf", "plants garden"],
      ["volunteer", "Volunteered", "heart", "community service"],
    ],
  ],
  [
    "Travel & surroundings",
    "dusk",
    [
      ["trip", "Started a trip", "plane", "holiday vacation"],
      ["homecoming", "Returned home", "home", "homecoming"],
      ["delay", "Travel disruption", "clock", "delay cancellation"],
      ["jetlag", "Jet lag", "moon", "timezone"],
      ["crowd", "A crowded place", "waves", "busy noise"],
      ["quiet", "Found a quiet place", "tree", "solitude silence"],
      ["weather", "Weather affected my day", "rain", "heat storm temperature"],
      ["explore", "Visited somewhere new", "compass", "discovery explore"],
    ],
  ],
  [
    "Money & milestones",
    "rose",
    [
      ["bill", "Unexpected expense", "wallet", "bill cost"],
      ["budget", "Budget review", "wallet", "finances savings"],
      ["paperwork", "Finished paperwork", "book", "administration forms"],
      ["housing", "Housing appointment", "home", "rent landlord viewing"],
      ["legal", "Legal appointment", "calendar", "advice hearing"],
      ["decision", "Made a big decision", "compass", "choice"],
      ["anniversary", "A meaningful anniversary", "gift", "milestone date"],
      ["goal", "Reached a personal goal", "flag", "achievement success"],
      ["setback", "A setback", "mountain", "obstacle"],
      ["good-news", "Received good news", "sun", "positive surprise"],
    ],
  ],
] as const;
export type EventOption = {
  id: string;
  name: string;
  icon: string;
  color: string;
  category: string;
  search: string;
};
export const eventOptions: EventOption[] = sections.flatMap(
  ([category, color, items]) =>
    items.map(([id, name, icon, search]) => ({
      id,
      name,
      icon,
      color,
      category,
      search,
    })),
);
export const customEvent: EventOption = {
  id: "custom",
  name: "Custom event",
  icon: "pen",
  color: "orchid",
  category: "Personal",
  search: "other own custom",
};
eventOptions.push(customEvent);
const byId = new Map(eventOptions.map((option) => [option.id, option]));
const legacy: Record<EventKind, string> = {
  "Panic attack": "panic",
  "Anxiety attack": "anxiety",
  "Depressive episode": "depression",
  "Other event": "custom",
};
export function eventOption(fields: Pick<EventFields, "kind" | "optionId">) {
  return byId.get(fields.optionId ?? legacy[fields.kind]) ?? customEvent;
}
export function eventKindFor(option: EventOption): EventKind {
  return (
    (Object.keys(legacy) as EventKind[]).find(
      (kind) => legacy[kind] === option.id,
    ) ?? "Other event"
  );
}
// Retired options remain in byId so historical records, links and edits keep their identity.
const pickerIds = new Set([
  "panic", "anxiety", "depression", "overwhelm", "grief", "anger", "relief", "joy", "lonely",
  "headache", "pain", "fatigue", "illness", "dizzy", "appointment", "therapy", "recovery",
  "insomnia", "wake", "nightmare", "rested", "start-med", "stop-med", "dose-change",
  "missed-dose", "med-concern", "conflict", "ask-help", "bereavement", "exam", "lost-job",
  "missed-meal", "appetite", "decision", "goal", "setback", "good-news", "custom",
]);
export function rankedOptions(events: readonly JournalEvent[]) {
  const usage = new Map<string, { count: number; last: string }>();
  for (const event of events) {
    const key = eventOption(event).id;
    const current = usage.get(key) ?? { count: 0, last: "" };
    const date = event.day + event.time;
    current.count++;
    if (date > current.last) current.last = date;
    usage.set(key, current);
  }
  // Stable sort preserves the curated order for options without any history.
  return eventOptions.filter(option => pickerIds.has(option.id) || usage.has(option.id)).sort(
    (a, b) =>
      (usage.get(b.id)?.count ?? 0) - (usage.get(a.id)?.count ?? 0) ||
      (usage.get(b.id)?.last ?? "").localeCompare(usage.get(a.id)?.last ?? ""),
  );
}
