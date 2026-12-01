// Each opening pairs with every ending in its own set.
const sets = [
  [
    "You can go slowly.|Find your rhythm.|Start small.|Pause here.|Take a breath.|Try again tomorrow.|Begin again.|Ask for company.|Choose your pace.|Give yourself time.|Rest a while.|Bring a friend.|Take your time.|Pause for tea.|Leave some wiggle room.|Go gently today.|Breathe first.|Keep a little hope.|Try one step.|Start right here.",
    "I'm rooting for you.|I'll cheer.|I'm here.|Pinkie promise.|You've got company.|I'll walk alongside.|I'll bring snacks.|I'll bring tea.|I'll keep pace.|I'll bring the blanket.",
  ],
  [
    "Tiny steps|Wobbly starts|Quiet tries|Fresh starts|Little victories|Honest check-ins|Gentle beginnings|Thoughtful pauses|Small changes|Patient hearts|Sleepy efforts|Tentative steps|Brave questions|Second tries|Slow mornings|Little comebacks|Baby steps|Unseen efforts|Small hopes|Shaky beginnings",
    "count too.|deserve kindness.|get gold stars.|still count.|belong here.|deserve a cheer.|matter here.|have my vote.|make me smile.|get tiny applause.",
  ],
  [
    "For showing up|For trying again|For asking|For your patience|For coming back|For checking in|For staying curious|For speaking up|For being honest|For taking stock|For reaching out|For today's effort|For starting small|For going gently|For listening|For choosing kindness|For your courage|For beginning again|For giving it time|For being here",
    "— a gold star.|— tiny applause.|— a little cheer.|— a warm hug.|— one proud smile.|— a heart sticker.|— a high five.|— a happy wiggle.|— a pinkie squeeze.|— a quiet hooray.",
  ],
  [
    "Still trying?|Tired today?|Feeling wobbly?|Starting over?|Going slowly?|Plans changed?|Rough morning?|Hard day?|Mixed feelings?|Big feelings?|Need company?|Feeling stuck?|Lost count?|Long week?|Frayed nerves?|Tiny setback?|Finding your rhythm?|Taking stock?|Same dose today?|Still figuring things out?",
    "You belong here.|I'm cheering quietly.|Tea's on.|Come sit awhile.|You're still welcome.|There's room here.|Have a hug.|I'm beside you.|Your effort matters.|Pull up a chair.",
  ],
  [
    "Your pace|Your next step|Today's check-in|Your small win|Your fresh start|Today's effort|Your quiet courage|Your wobbly start|Your honesty|Your patience|This little pause|Your latest try|Your kind heart|Your persistence|Your first step|Your gentle approach|Your slow start|Your brave question|Your curiosity|Your hope",
    "matters.|counts.|deserves kindness.|has my vote.|is worth celebrating.|gets a gold star.|gets a little cheer.|makes me smile.|belongs here.|deserves some love.",
  ],
] as const;

const lines = sets.flatMap(([openings, endings]) =>
  openings.split("|").flatMap((start) => endings.split("|").map((end) => start + " " + end)),
);

// A seeded Fisher–Yates shuffle gives every tracking day a stable place in
// the deck across reloads and devices, with no repeats before the deck cycles.
let seed = 0x4b494e44;
for (let i = lines.length - 1; i > 0; i--) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const j = Math.floor((seed / 2 ** 32) * (i + 1));
  [lines[i], lines[j]] = [lines[j], lines[i]];
}

export function dailyKindness(day: string) {
  const index = Date.parse(day + "T00:00:00Z") / 86400000;
  return lines[((index % lines.length) + lines.length) % lines.length];
}
