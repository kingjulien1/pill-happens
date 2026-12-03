"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, BookOpenText, Download, FileUp, NotebookPen, Sparkles } from "lucide-react";
import { CheckInSection } from "./check-in-section";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { ResponsiveModal } from "./responsive-modal";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { intakeLaunchFace } from "@/lib/today-control-paint";
import { ReflectionDialog } from "./reflection-dialog";
import { useDailyWriting } from "./use-daily-writing";
import { useReflectionSave } from "./use-reflection-save";
import { useJournal } from "./journal-provider";
import { dailyJournalPages, DAILY_JOURNAL_MAX_LENGTH } from "@/lib/daily-journal";
import { reflectionStats } from "@/lib/reflection-writing";
import { formatDay, shiftDayKey, type AppData } from "@/lib/domain";
import styles from "./journal-check-in.module.css";

type Suggestion = { markdown: string; summary: string; source: string };

export function JournalCheckIn({ data, day }: { data: AppData; day: string }) {
  const [open, setOpen] = useState(false);
  const [writingOpen, setWritingOpen] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [reviewStatus, setReviewStatus] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [importText, setImportText] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const writingTrigger = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const openedNote = useRef("");
  const id = useId();
  const { busy } = useJournal();
  const writing = useDailyWriting(day, data.dailyCheckIns);
  const save = useReflectionSave({ day, period: "morning", note: writing.note, checkIn: writing.page, baseUpdatedAt: writing.baseUpdatedAt, acknowledge: writing.acknowledge, disabled: busy });
  const stats = useMemo(() => reflectionStats(writing.note), [writing.note]);
  const pages = useMemo(() => [...dailyJournalPages(data.dailyCheckIns).entries()].sort(([a], [b]) => b.localeCompare(a)), [data.dailyCheckIns]);
  const recent = pages.filter(([key]) => key !== day && key <= day).slice(0, 4);
  const week = Array.from({ length: 7 }, (_, index) => {
    const key = shiftDayKey(day, index - 6);
    const note = key === day ? writing.note : pages.find(([date]) => date === key)?.[1].note ?? "";
    return { day: key, words: reflectionStats(note).words };
  });
  const maxWords = Math.max(1, ...week.map((item) => item.words));
  const changeWriting = (next: boolean) => {
    setWritingOpen(next);
    if (next) { openedNote.current = writing.note; return; }
    const source = writing.note;
    if (!source.trim() || source === openedNote.current) return;
    const current = ++request.current;
    setSuggestion(null); setReviewing(true); setReviewStatus("Preparing a writing suggestion…");
    void fetch("/api/journal/suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day, note: source }) })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Suggestion unavailable.");
        if (request.current === current) { setSuggestion({ ...result, source }); setReviewStatus("A suggestion is ready to review."); }
      })
      .catch((error: unknown) => { if (request.current === current) setReviewStatus(error instanceof Error ? error.message : "Suggestion unavailable. Your original is safe."); })
      .finally(() => { if (request.current === current) setReviewing(false); });
  };
  const exportPage = () => {
    const url = URL.createObjectURL(new Blob([writing.note], { type: "text/markdown;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `journal-${day}.md`; anchor.click(); URL.revokeObjectURL(url);
  };
  const importFile = async (selected?: File) => {
    if (!selected) return;
    setImportError("");
    if (selected.size > DAILY_JOURNAL_MAX_LENGTH * 4) { setImportError("This file is too large for a daily page."); return; }
    try {
      const text = await selected.text();
      if (text.length > DAILY_JOURNAL_MAX_LENGTH) throw new Error("This file is too large for a daily page.");
      setImportText(text);
    } catch (error) { setImportError(error instanceof Error ? error.message : "The file could not be read."); }
  };
  return <>
    <button ref={trigger} type="button" className={styles.trigger} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
      <BookOpenText aria-hidden="true" /><strong>Open Journal Check-In</strong><span>{stats.words ? `${stats.words} words today` : "Your page awaits"}</span><ArrowUpRight aria-hidden="true" />
    </button>
    <ResponsiveModal open={open} onOpenChange={setOpen} returnFocus={() => trigger.current} headerVariant="intake" title={<span className={styles.title}><NotebookPen aria-hidden="true" /> Journal Check-In</span>} context={<JournalDialogSubheading title={formatDay(day, { weekday: "long", month: undefined, day: undefined })} detail={formatDay(day, { weekday: undefined, month: "long" })} />} description="Your words, your pace. Pick up today’s page, revisit a moment, or see how your writing has grown." >
      <div className={styles.body}>
        <CheckInSection caption="Today’s page" context="One day, one journal" description="Start wherever you are. Your writing saves as you go, independently of your check-ins.">
          <div className={styles.panel}>
            <div className={styles.pageHead}><span><Sparkles aria-hidden="true" /> {stats.words ? "Your opening lines" : "A place to begin"}</span><small>{stats.words} words · {stats.paragraphs} paragraphs</small></div>
            <p className={styles.excerpt}>{suggestion?.source === writing.note ? suggestion.summary : stats.excerpt || "What is one small thing you want to remember about today?"}</p>
            <ReflectionDialog launcherRef={writingTrigger} id={`${id}-writing`} value={writing.note} onChange={writing.setNote} disabled={busy} day={day} period="morning" open={writingOpen} onOpenChange={changeWriting} savedAt={writing.page?.updatedAt} saving={save.controls} stats={stats} launcher={<SecondaryIntakeButton ref={writingTrigger} face={intakeLaunchFace(data.medications)} icon={<NotebookPen />}>{stats.words ? "Keep Writing" : "Start Writing"}</SecondaryIntakeButton>} />
            <p className={styles.muted}>{save.controls.message}</p>
          </div>
        </CheckInSection>
        <CheckInSection caption="A little polish" context="Your words first" description="After you close the editor, a suggested edit and short summary can help you review your writing. Your original stays in place until you apply it.">
          <div className={styles.panel} aria-live="polite"><div className={styles.pageHead}><span><Sparkles aria-hidden="true" /> Writing review</span><small>{reviewing ? "Preparing" : suggestion ? "Ready" : "Optional"}</small></div><p>{suggestion?.summary || reviewStatus || "Write or change today’s page to prepare a suggestion when you close the editor."}</p>{suggestion && <><details><summary>Read suggested version</summary><pre className={styles.suggestion}>{suggestion.markdown}</pre></details><div className={styles.actions}><button type="button" disabled={writing.note !== suggestion.source} onClick={() => { writing.setNote(suggestion.markdown); setSuggestion(null); setReviewStatus("Suggestion added to your page. Your changes save as you write."); }}>Apply suggestion</button><button type="button" onClick={() => { setSuggestion(null); setReviewStatus("Original kept."); }}>Keep original</button></div>{writing.note !== suggestion.source && <p className={styles.muted}>Your page changed after this suggestion was prepared. Close the editor again to review the latest version.</p>}</>}</div>
        </CheckInSection>
        <CheckInSection caption="Writing in motion" context="Last seven days" description="A small view of the words you recorded, including today’s current draft.">
          <div className={styles.panel}><div className={styles.metrics}><div><strong>{pages.length + (!writing.page && stats.words ? 1 : 0)}</strong><span>pages</span></div><div><strong>{week.filter((item) => item.words).length}/7</strong><span>days written</span></div><div><strong>{stats.words}</strong><span>today’s words</span></div></div><div className={styles.chart} aria-label="Words written over the last seven days">{week.map((item) => <div key={item.day} title={`${formatDay(item.day)}: ${item.words} words`}><span style={{ height: `${Math.max(4, item.words / maxWords * 100)}%` }} /><small>{formatDay(item.day, { weekday: "short", month: undefined, day: undefined })}</small></div>)}</div></div>
        </CheckInSection>
        <CheckInSection caption="Recent pages" context="In your own words" detail={<Link href="/journal" onClick={() => setOpen(false)}>All journals ↗</Link>} description="Return to an earlier day whenever you need it.">
          <div className={styles.panel}>{recent.length ? recent.map(([date, page]) => <Link className={styles.entry} href={`/journal/${date}`} key={date} onClick={() => setOpen(false)}><span><strong>{formatDay(date, { weekday: undefined, month: "short" })}</strong><small>{reflectionStats(page.note).excerpt || "Journal entry"}</small></span><ArrowUpRight aria-hidden="true" /></Link>) : <p className={styles.muted}>Your earlier pages will appear here as you write.</p>}</div>
        </CheckInSection>
        <CheckInSection caption="Take your words with you" context="Import / export" description="Export today’s page as Markdown, or bring a text or Markdown file into this day.">
          <div className={styles.panel}><div className={styles.actions}><button type="button" onClick={exportPage} disabled={!writing.note.trim()}><Download /> Export page</button><button type="button" onClick={() => file.current?.click()}><FileUp /> Import file</button><input ref={file} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} /></div>{importError && <p role="alert">{importError}</p>}{importText !== null && <div className={styles.import}><p>Ready to import {importText.length.toLocaleString()} characters. Append them to today’s page?</p><div className={styles.actions}><button type="button" disabled={(writing.note.length + importText.length + 2) > DAILY_JOURNAL_MAX_LENGTH} onClick={() => { writing.setNote([writing.note, importText].filter(Boolean).join("\n\n")); setImportText(null); }}>Append to page</button><button type="button" onClick={() => setImportText(null)}>Cancel</button></div></div>}</div>
        </CheckInSection>
      </div>
    </ResponsiveModal>
  </>;
}
