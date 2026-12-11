import {
  DAILY_MOODS,
  dailyMoodById,
  type DailyMood,
  type DailyMoodOption,
} from "./daily-mood-catalog";

/** Close alternatives remain valid for earlier records and searchable under a clearer choice. */
const DAILY_MOOD_ALIASES = {
  peaceful: "calm",
  steady: "balanced",
  unhurried: "patient",
  pensive: "reflective",
  quiet: "calm",
  centered: "grounded",
  settled: "calm",
  "at-ease": "calm",
  reassured: "relieved",
  soothed: "calm",
  secure: "safe",
  composed: "calm",
  "in-control": "confident",
  unbothered: "calm",
  unburdened: "relieved",
  "in-tune": "present",
  joyful: "happy",
  optimistic: "hopeful",
  lighthearted: "playful",
  delighted: "happy",
  cheerful: "happy",
  elated: "excited",
  radiant: "happy",
  blissful: "happy",
  thrilled: "excited",
  uplifted: "encouraged",
  "pleasantly-surprised": "surprised",
  appreciative: "grateful",
  tickled: "amused",
  sunny: "happy",
  buoyant: "hopeful",
  satisfied: "content",
  enchanted: "wonderstruck",
  close: "connected",
  warm: "tender",
  belonging: "included",
  seen: "understood",
  heard: "understood",
  valued: "appreciated",
  cherished: "loved",
  welcomed: "included",
  "cared-for": "supported",
  held: "supported",
  affectionate: "loving",
  empathetic: "compassionate",
  kind: "compassionate",
  friendly: "social",
  outgoing: "social",
  "open-hearted": "loving",
  "in-good-company": "connected",
  "part-of-something": "included",
  restored: "rested",
  awake: "energized",
  ready: "motivated",
  brave: "confident",
  eager: "motivated",
  driven: "determined",
  capable: "confident",
  empowered: "confident",
  bold: "confident",
  fearless: "confident",
  tenacious: "persistent",
  "self-assured": "confident",
  "up-for-it": "motivated",
  invigorated: "energized",
  recharged: "energized",
  absorbed: "in-the-flow",
  committed: "determined",
  engaged: "focused",
  heavy: "low",
  tearful: "sad",
  sluggish: "tired",
  fragile: "vulnerable",
  "hopeful-but-tired": "tired",
  weary: "tired",
  exhausted: "tired",
  sleepy: "tired",
  "worn-out": "tired",
  depleted: "drained",
  deflated: "disappointed",
  "let-down": "disappointed",
  melancholy: "sad",
  disheartened: "discouraged",
  unfulfilled: "empty",
  flat: "numb",
  worried: "anxious",
  uneasy: "anxious",
  "on-edge": "anxious",
  pressured: "stressed",
  rushed: "impatient",
  "spaced-out": "foggy",
  mixed: "conflicted",
} as const satisfies Partial<Record<DailyMood, DailyMood>>;

/** A concise picker library, while DAILY_MOODS retains every saved ID and its display metadata. */
export const DAILY_MOOD_CHOICES = DAILY_MOODS.filter(
  (mood) => !(mood.value in DAILY_MOOD_ALIASES),
);

const moodAliasSearch = new Map<DailyMood, string>();
for (const [value, target] of Object.entries(DAILY_MOOD_ALIASES)) {
  const alias = dailyMoodById(value as DailyMood)!;
  const existing = moodAliasSearch.get(target) ?? "";
  moodAliasSearch.set(
    target,
    `${existing} ${alias.label} ${alias.value} ${alias.keywords}`,
  );
}

export const DAILY_MOOD_FAMILIES = [
  { value: "grounded", label: "Steady" },
  { value: "bright", label: "Bright" },
  { value: "connected", label: "Connected" },
  { value: "energized", label: "Energized" },
  { value: "low", label: "Low" },
  { value: "unsettled", label: "Unsettled" },
] as const;

export function shuffleDailyMoods(random: () => number = Math.random) {
  const moods = [...DAILY_MOODS];
  for (let end = moods.length - 1; end > 0; end--) {
    const pick = Math.floor(random() * (end + 1));
    [moods[end], moods[pick]] = [moods[pick], moods[end]];
  }
  return moods;
}

const searchText = new Map(
  DAILY_MOODS.map((mood) => [
    mood.value,
    `${mood.label} ${mood.value} ${mood.family} ${mood.keywords} ${moodAliasSearch.get(mood.value) ?? ""}`.toLocaleLowerCase(),
  ]),
);

/** Normalize the query once per filter, including search terms from legacy mood aliases. */
export function dailyMoodMatcher(query: string) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return (mood: DailyMoodOption) => {
    const text = searchText.get(mood.value) ?? "";
    return words.every((word) => text.includes(word));
  };
}

export function matchesDailyMood(mood: DailyMoodOption, query: string) {
  return dailyMoodMatcher(query)(mood);
}
