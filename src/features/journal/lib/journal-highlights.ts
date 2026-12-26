import { formatJournalEntryHeading } from "./journal-entry-template";
import { reflectionPlainText } from "./reflection-writing";

// A single unpunctuated paragraph still yields readable excerpts from across the page.
function excerpts(line: string): string[] {
  if (line.length <= 280) return line ? [line] : [];
  const parts: string[] = [];
  let start = 0;
  while (line.length - start > 280) {
    const chunk = line.slice(start, start + 278);
    const boundary = chunk.search(/\s+\S*$/u);
    const end = start + (boundary > 120 ? boundary : chunk.length);
    parts.push(line.slice(start, end).trim() + "…");
    start = end;
  }
  const last = line.slice(start).trim();
  if (last) parts.push(last);
  return parts;
}

// Select excerpts in reading order, retaining the author's words.
export function journalHighlights(note: string, day: string) {
  const [first, ...rest] = note.trimStart().split("\n");
  const calendar = first.replace(/\s+(?:--|—|–)(?:\s.*)?$/u, "").trim();
  const calendarHeading = formatJournalEntryHeading(day).replace(/ --$/, "");
  const plain = reflectionPlainText(
    calendar === calendarHeading || calendar === "# " + day
      ? rest.join("\n")
      : note,
  );
  const sentences = plain
    .split(/(?<=[.!?。！？])\s+|\n+/u)
    .flatMap((line) => excerpts(line.trim()));
  if (sentences.length <= 3) return sentences;
  const terms = sentences.map(
    (line) =>
      new Set(line.toLocaleLowerCase().match(/[\p{L}\p{M}]{4,}/gu) ?? []),
  );
  const occurrences = new Map<string, number>();
  for (const words of terms)
    for (const word of words)
      occurrences.set(word, (occurrences.get(word) ?? 0) + 1);
  const covered = new Set<string>();
  const picks: string[] = [];
  for (let part = 0; part < 3; part++) {
    const start = Math.floor((part * sentences.length) / 3);
    const end = Math.floor(((part + 1) * sentences.length) / 3);
    let best = -1;
    let high = -Infinity;
    for (let i = start; i < end; i++) {
      if (picks.includes(sentences[i])) continue;
      let score = 0;
      for (const word of terms[i]) {
        if (!covered.has(word))
          score += Math.min(3, occurrences.get(word) ?? 1);
      }
      score /= Math.sqrt(Math.max(1, terms[i].size));
      if (score > high) {
        high = score;
        best = i;
      }
    }
    if (best >= 0) {
      picks.push(sentences[best]);
      for (const word of terms[best]) covered.add(word);
    }
  }
  return picks;
}
