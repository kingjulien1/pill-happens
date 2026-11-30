// Each opening pairs with every ending in its own set.
const sets = [
  [
    "Take the soft chair.|Put your feet up.|Find a patch of sun.|Borrow the good blanket.|Let your shoulders drop.|Rest your eyes a minute.|Lean against something sturdy.|Give your tired legs a break.|Leave the dishes soaking.|Take the slow way home.",
    "You've earned some ease.|The world can hold itself up.|Let gravity do a shift.|Even the kettle gets a break.|The sky can wait.|Nobody grades the landing.|You get to be tired.|Let somebody else hurry.|No permission slip required.|Your bones vote yes.",
  ],
  [
    "One honest line.|A date scribbled down.|One little check-in.|A note in the margin.|A few words for later.|A small detail remembered.|A timestamp kept.|One moment on paper.|A trace of an ordinary day.|A line in your own words.",
    "Tomorrow you says thanks.|A breadcrumb for later.|Enough to find your way back.|A small kindness in writing.|Future you loves a clue.|The plot thickens gently.|A gift to your foggy memory.|One less mystery tomorrow.|Look at you leaving a light on.|Even detectives need notes.",
  ],
  [
    "You can begin again.|You can change your mind.|You can try a smaller step.|You can pick this up tomorrow.|You can take another route.|You can ask for a hand.|You can give yourself time.|You can go at walking speed.|You can start in the middle.|You can redraw the map.",
    "The door still opens.|No grand speech needed.|Your place is still here.|There is room for that.|The committee of houseplants approves.|No trumpet section required.|You get another page.|Nobody owns the starting line.|You still belong here.|The moon won't file a complaint.",
  ],
  [
    "Here's to the crooked smile.|Here's to a terrible pun.|Here's to the unexpectedly good song.|Here's to a warm mug.|Here's to clean socks.|Here's to the sunny windowsill.|Here's to the dog's ridiculous ears.|Here's to a peach that tastes of summer.|Here's to a laugh through your nose.|Here's to the last good biscuit.",
    "Tiny joy counts.|Keep that bit.|Let it be lovely.|Life owes you a few of those.|Some things deserve an encore.|A little delight suits you.|Worth a moment of reverence.|The gloom can share the room.|A fine reason to linger.|Put that on the good list.",
  ],
  [
    "A rough day has rough edges.|Some mornings arrive sideways.|A heavy week feels heavy.|Sometimes the plan gets soggy.|Some days have too many corners.|Sometimes the plot goes missing.|A bad afternoon drags its feet.|Sometimes your good socks get wet.|Some evenings land with a thud.|Sometimes the lift smells of Monday.",
    "Be gentle with yourself.|You're good company anyway.|I hope the next bit is softer.|Save a little kindness for you.|Let a friend hear about it.|You still deserve the warm blanket.|You needn't make it sound prettier.|There is room for you here.|Your heart deserves a soft landing.|Have the nice mug anyway.",
  ],
  [
    "Someone remembers your laugh.|Someone still uses a phrase of yours.|Someone smiled at your message.|Someone kept your note.|Someone noticed you made room.|Someone remembers your kindness.|Someone learned a song from you.|Someone still tells that story.|Someone felt welcome near you.|Someone heard you say thank you.",
    "Little things travel.|That's a lovely kind of echo.|Warmth has legs.|Kindness is sneaky like that.|A small thing can stay.|That's a good mark to leave.|Some ripples go a long way.|That's yours in the world.|People carry bits of each other.|What a sweet little haunting.",
  ],
  [
    "The laundry can wait.|The inbox can sulk.|The dust can settle.|The calendar can cope.|The crumbs can have the table.|The clock can mind its business.|The ironing can stay wrinkled.|The list can take a number.|The vacuum can sleep in.|The cobweb can renew its lease.",
    "You're allowed a quiet minute.|Tea first.|Save some afternoon for yourself.|A breath belongs to you.|You've done enough for a pause.|Go look at the sky.|There's a human to look after.|Your tired self gets a say.|Take the unhurried minute.|The sofa has an opening.",
  ],
  [
    "Small steps count.|A wobbly start counts.|Asking for help counts.|Keeping your appointment counts.|Showing up late counts.|Saying what hurt counts.|Trying a new way counts.|Naming what you need counts.|Learning your limits counts.|Coming back counts.",
    "Credit where it's due.|Give yourself that one.|Quiet courage is still courage.|No audience required.|Let that sink in.|The applause can be tiny.|Your effort has a witness in you.|Keep that little win.|Gold star, slightly crooked.|There's heart in that.",
  ],
  [
    "If your friend felt this tired,|If a loved one had your week,|If someone you love stumbled,|If your favourite person needed time,|If a friend told you this story,|If your oldest friend felt stuck,|If a dear friend needed a break,|If your pal had a shaky morning,|If someone close felt overwhelmed,|If a friend showed up in tears,",
    "you'd pull up a chair. Yours is here.|you'd listen. You deserve that too.|you'd soften your voice. Try it inward.|you'd make room. Save some for you.|you'd offer tea. Make it two.|you'd give them time. Take some too.|you'd let them be human. Join the club.|you'd stay kind. Count yourself in.|you'd skip the lecture. Same deal here.|you'd reach for the good blanket. Share it.",
  ],
  [
    "I hope you find|May today bring|Here's wishing you|There's still room for|Leave the door open for|I'll quietly root for|May the next hour bring|I'd love for you to have|Here's to making space for|Save a corner of today for",
    "one gentle surprise.|a little ridiculous laughter.|a moment that feels like home.|a song worth humming.|a soft place to land.|a familiar voice.|a laugh that sneaks up on you.|an unhurried hello.|a bit of ordinary magic.|a kindness you can keep.",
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
