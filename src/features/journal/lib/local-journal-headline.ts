import { journalHighlights } from "./journal-highlights";

const common = new Set(
  (
    "a an the and or that this to of for from with at on in my your i me we our was were is are had have has it as so then just today really very again day morning evening " +
    "der die das den dem des ein eine einen einer und oder dass dieser zu zum zur von mit auf im in am für ich mich mir mein meine wir war waren bin ist sind habe hat es so dann heute sehr wieder tag morgen abend"
  ).split(" "),
);

/** Extractive title for offline/unconfigured journals. Rank terms by their
 * co-occurrence graph, then choose a short original clause. Never splice words
 * from different sentences, translate the entry or invent an interpretation. */
export function localJournalHeadline(note: string, day: string) {
  const clauses = journalHighlights(note, day)
    .flatMap((line) => line.split(/[;。！？!?]|[,:]\s+|\s+[—–]\s+/u))
    .map((line) => line.trim().replace(/[.…]+$/u, ""))
    .filter(Boolean);
  const tokens = (value: string) =>
    value.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const graph = new Map<string, Map<string, number>>();
  for (const clause of clauses) {
    const words = tokens(clause).filter((word) => !common.has(word));
    words.forEach((word, index) => {
      const edges = graph.get(word) ?? new Map<string, number>();
      graph.set(word, edges);
      for (const neighbor of words.slice(Math.max(0, index - 2), index + 3)) {
        if (neighbor !== word)
          edges.set(neighbor, (edges.get(neighbor) ?? 0) + 1);
      }
    });
  }
  let rank = new Map([...graph.keys()].map((word) => [word, 1]));
  const degrees = new Map(
    [...graph].map(([word, edges]) => [
      word,
      [...edges.values()].reduce((a, b) => a + b, 0),
    ]),
  );
  for (let pass = 0; pass < 6; pass++) {
    const next = new Map<string, number>();
    for (const [word, edges] of graph) {
      let score = 0.15;
      for (const [neighbor, weight] of edges)
        score += (0.85 * weight * rank.get(neighbor)!) / degrees.get(neighbor)!;
      next.set(word, score);
    }
    rank = next;
  }
  // Prefer a complete short thought; longer prose supplies intact topic phrases.
  const candidates = clauses.flatMap((text) => {
    const words = text.split(/\s+/u);
    if (words.length <= 8 && text.length <= 85) return [{ text, whole: true }];
    const parts = text.split(
      /\s+(?:and|but|because|while|after|when|that|und|aber|weil|während|nachdem|dass)\s+/iu,
    );
    return parts.flatMap((part) => {
      const terms = part.split(/\s+/u);
      if (terms.length <= 8 && part.length <= 85)
        return [{ text: part, whole: true }];
      // Preserve polarity when a long clause must be shortened. If its
      // qualification cannot fit, use another clause or the authored title.
      const negated = terms.some(term=>/^(?:not|no|never|without|didn['’]t|wasn['’]t|kein(?:e|en|em|er|es)?|nicht|nie|ohne)$/iu.test(term));
      if (negated) return [];
      // Score successive excerpts too, so a long unpunctuated note needn't start at its first word.
      return terms
        .slice(0, -5)
        .map((_, i) => ({
          text: terms.slice(i, i + 6).join(" "),
          whole: false,
        }))
        .filter((c) => c.text.length <= 82);
    });
  });
  let best = "",
    high = -Infinity;
  for (const candidate of candidates) {
    const words = tokens(candidate.text);
    if (!words.length) continue;
    const sum = [...new Set(words)].reduce(
      (acc, word) => acc + (rank.get(word) ?? 0),
      0,
    );
    const score =
      sum / Math.sqrt(words.length) +
      (candidate.whole ? 1.5 : 0) -
      (common.has(words.at(-1)!) ? 1 : 0);
    if (score > high) {
      high = score;
      best = candidate.text + (candidate.whole ? "" : "…");
    }
  }
  return best;
}
