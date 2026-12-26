import { useMemo, useState } from "react";
import { BookOpenText, Check, ChevronDown, Copy } from "lucide-react";
import { formatDay } from "@/lib/domain";
import { journalHighlights } from "./lib/journal-highlights";
import styles from "./journal-check-in.module.css";

export function JournalDayBrief({ note, day }: { note: string; day: string }) {
  const highlights = useMemo(() => journalHighlights(note, day), [note, day]);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState("");
  const digest = highlights.join("\n\n");
  const long = digest.length > 125 || highlights.length > 1;
  return (
    <section className={styles.brief} aria-label="Day in brief">
      <div className={styles.briefDate}>
        <BookOpenText size={16} aria-hidden />
        Journal Check-In{" "}
        <time dateTime={day}>
          {formatDay(day, { weekday: "short", month: "short", day: "numeric" })}
        </time>
      </div>
      <h3>Day in brief</h3>
      {highlights.length ? (
        <>
          <ul
            className={styles.highlights}
            data-collapsed={(long && !expanded) || undefined}
          >
            {(expanded ? highlights : highlights.slice(0, 1)).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <div className={styles.briefActions}>
            {long && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                <ChevronDown size={14} aria-hidden />
                {expanded ? "Show less" : "Read full summary"}
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(digest);
                  setCopied(digest);
                } catch {
                  setExpanded(true);
                  setCopied("unavailable");
                }
              }}
            >
              {copied === digest ? <Check size={14} /> : <Copy size={14} />}{" "}
              {copied === digest ? "Copied" : "Copy summary"}
            </button>
          </div>
          {copied === "unavailable" && (
            <small role="status">Select the summary text to copy it.</small>
          )}
        </>
      ) : (
        <p>A few lines about your day will give this page its first summary.</p>
      )}
    </section>
  );
}
