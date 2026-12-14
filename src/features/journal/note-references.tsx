"use client";

import { useMemo } from "react";
import Markdown from "react-markdown";
import { useJournal } from "@/providers/journal-provider";
import { dayKey } from "@/lib/domain";
import {
  createJournalReferenceAliases,
  remarkJournalReferences,
} from "./lib/journal-reference-markdown";
import { parseJournalMentionHref } from "./lib/journal-mentions";
import { createJournalPreviewReferenceExtractor } from "./lib/journal-preview-references";

/** Recognize journal markers in previously saved notes without rewriting their source. */
export function NoteReferences({ value, day }: { value: string; day: string }) {
  const { data, now } = useJournal();
  const aliases = useMemo(() => createJournalReferenceAliases(data), [data]);
  if (!/[@/]/.test(value)) return value;
  const today = data && now ? dayKey(now, data.settings.timezone) : day;
  return (
    <Markdown
      skipHtml
      allowedElements={["a"]}
      unwrapDisallowed
      remarkPlugins={[
        [remarkJournalReferences, { aliases, today, referenceDay: day }],
      ]}
      components={{
        a: ({ href, children }) =>
          href && parseJournalMentionHref(href) ? (
            <a className="journal-note-link" href={href}>
              {children}
            </a>
          ) : (
            <>{children}</>
          ),
      }}
    >
      {value}
    </Markdown>
  );
}

/** Editable notes retain their source; these links also work when reopening an old draft. */
export function NoteReferenceLinks({
  value,
  day,
}: {
  value: string;
  day: string;
}) {
  const { data, now } = useJournal();
  const today = data && now ? dayKey(now, data.settings.timezone) : day;
  const extract = useMemo(
    () => createJournalPreviewReferenceExtractor(data, today),
    [data, today],
  );
  const links = useMemo(
    () => (/[@/]/.test(value) ? extract(value, day) : []),
    [extract, value, day],
  );
  if (!links.length) return null;
  return (
    <nav className="journal-note-links" aria-label="References in this note">
      {links.map((link) => (
        <a key={link.key} href={link.href} className="journal-note-link">
          {link.label}
        </a>
      ))}
    </nav>
  );
}
