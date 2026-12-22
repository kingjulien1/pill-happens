"use client";

import { EveningJournalSection } from "./evening-journal-section";
import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, BookOpenText, Download, FileUp, Feather, CloudCheck, Sparkles } from "lucide-react";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { CheckInTrigger } from "@/components/buttons/check-in-trigger";
import { JournalWritingActivity } from "./journal-writing-activity";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import { ReflectionDialog } from "./reflection-dialog";
import { useDailyWriting } from "./use-daily-writing";
import { JournalWritingStatus } from "./journal-writing-status";
import { useReflectionSave } from "./use-reflection-save";
import { useJournal } from "@/providers/journal-provider";
import { dailyJournalPages, DAILY_JOURNAL_MAX_LENGTH } from "./lib/daily-journal";
import { reflectionStats } from "./lib/reflection-writing";
import { dayKey, formatDay, type AppData } from "@/lib/domain";
import styles from "./journal-check-in.module.css";

type Suggestion = { markdown: string; summary: string; source: string };

export function JournalCheckIn({ data, day, onOpenLibrary, libraryDialog }: {
  data: AppData;
  day: string;
  onOpenLibrary?: () => void;
  libraryDialog?: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onClosed: () => void;
    returnFocus: () => HTMLElement | null;
  };
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = libraryDialog?.open ?? internalOpen;
  const setOpen = libraryDialog?.onOpenChange ?? setInternalOpen;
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
  const { busy, now } = useJournal();
  const isToday = !!now && day === dayKey(now, data.settings.timezone);
  const pageLabel = isToday ? "Today’s page" : "This day’s page";
  const writing = useDailyWriting(day, data.dailyCheckIns);
  const save = useReflectionSave({ day, period: "morning", note: writing.note, checkIn: writing.page, baseUpdatedAt: writing.baseUpdatedAt, acknowledge: writing.acknowledge, disabled: busy });
  const stats = useMemo(() => reflectionStats(writing.note), [writing.note]);
  const synced = save.controls.status === "saved" && Boolean(writing.note.trim()) && Boolean(save.controls.lastSavedAt);
  const statusId = `${id}-writing-status`;
  const pages = useMemo(() => dailyJournalPages(data.dailyCheckIns), [data.dailyCheckIns]);
  const recent = useMemo(() => [...pages].filter(([key]) => key < day)
    .sort(([a], [b]) => b.localeCompare(a)).slice(0, 4), [pages, day]);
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
    <CheckInTrigger
      ref={trigger}
      className={styles.triggerSpacing}
      icon={BookOpenText}
      label="Open Journal Check-In"
      summary={stats.words ? `${stats.words} ${stats.words === 1 ? "word" : "words"} ${isToday ? "today" : "on this day"}` : "Your page awaits"}
      open={open}
      onOpen={() => setOpen(true)}
    />
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={next => { if (!next) libraryDialog?.onClosed(); }}
      returnFocus={() => libraryDialog?.returnFocus() ?? trigger.current}
      headerVariant="intake"
      surfaceClassName={styles.journalSurface}
      title="Journal Check-In"
      context={formatDay(day, { weekday: "long", month: undefined, day: undefined })}
      contextDetail={formatDay(day, { weekday: undefined, month: "long", year: isToday ? undefined : "numeric" })}
      description="Your words, your pace. Pick up this page, revisit a moment, or see how your writing has grown."
    >
      <div className={styles.body}>
        <CheckInSection
          caption={pageLabel}
          detail={`${stats.words} ${stats.words === 1 ? "word" : "words"} · ${stats.paragraphs} ${stats.paragraphs === 1 ? "paragraph" : "paragraphs"}`}
          description="Your writing saves automatically as you edit."
        >
          <div className={`${styles.panel} ${styles.writingPanel}`}>
            <p className={styles.excerpt}>{suggestion?.source === writing.note ? suggestion.summary : stats.excerpt || "What is one small thing you want to remember about this day?"}</p>
            <ReflectionDialog
              launcherRef={writingTrigger} id={`${id}-writing`} value={writing.note}
              onChange={writing.setNote} disabled={busy} day={day} period="morning"
              open={writingOpen} onOpenChange={changeWriting} savedAt={writing.page?.updatedAt}
              saving={save.controls} stats={stats}
              launcher={
                <SecondaryIntakeButton
                  ref={writingTrigger} className={styles.writingButton} aria-describedby={statusId}
                  face={intakeLaunchFace(data.medications)}
                  leadingIcon={<Feather size={19.4} strokeWidth={2.6} />}
                  backdrop={synced && <span className={styles.syncedSeal} aria-hidden="true"><CloudCheck /></span>}
                >
                  {stats.words ? "Keep Writing" : "Start Writing"}
                </SecondaryIntakeButton>
              }
            />
            <JournalWritingStatus id={statusId} controls={save.controls} synced={synced} timezone={data.settings.timezone} />
          </div>
        </CheckInSection>
        <CheckInSection caption="A little polish" context="Your words first" description="After you close the editor, a suggested edit and short summary can help you review your writing. Your original stays in place until you apply it.">
          <div className={styles.panel} aria-live="polite"><div className={styles.pageHead}><span><Sparkles aria-hidden="true" /> Writing review</span><small>{reviewing ? "Preparing" : suggestion ? "Ready" : "Optional"}</small></div><p>{suggestion?.summary || reviewStatus || "Write or change this page to prepare a suggestion when you close the editor."}</p>{suggestion && <><details><summary>Read suggested version</summary><pre className={styles.suggestion}>{suggestion.markdown}</pre></details><div className={styles.actions}><button type="button" disabled={writing.note !== suggestion.source} onClick={() => { writing.setNote(suggestion.markdown); setSuggestion(null); setReviewStatus("Suggestion added to your page. Your changes save as you write."); }}>Apply suggestion</button><button type="button" onClick={() => { setSuggestion(null); setReviewStatus("Original kept."); }}>Keep original</button></div>{writing.note !== suggestion.source && <p className={styles.muted}>Your page changed after this suggestion was prepared. Close the editor again to review the latest version.</p>}</>}</div>
        </CheckInSection>
        <JournalWritingActivity day={day} pages={pages} pageStats={stats} isToday={isToday} />
        <CheckInSection caption="Recent pages" context="In your own words" detail={<Link href="/journal" onNavigate={() => { setOpen(false); onOpenLibrary?.(); }}>All journals ↗</Link>} description="Return to an earlier day whenever you need it.">
          <div className={styles.panel}>{recent.length ? recent.map(([date, page]) => <Link className={styles.entry} href={`/journal/${date}`} key={date} onClick={() => setOpen(false)}><span><strong>{formatDay(date, { weekday: undefined, month: "short" })}</strong><small>{reflectionStats(page.note).excerpt || "Journal entry"}</small></span><ArrowUpRight aria-hidden="true" /></Link>) : <p className={styles.muted}>Your earlier pages will appear here as you write.</p>}</div>
        </CheckInSection>
        <CheckInSection caption="Take your words with you" context="Import / export" description="Export this page as Markdown, or bring a text or Markdown file into this day.">
          <div className={styles.panel}><div className={styles.actions}><button type="button" onClick={exportPage} disabled={!writing.note.trim()}><Download /> Export page</button><button type="button" onClick={() => file.current?.click()}><FileUp /> Import file</button><input ref={file} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} /></div>{importError && <p role="alert">{importError}</p>}{importText !== null && <div className={styles.import}><p>Ready to import {importText.length.toLocaleString()} characters. Append them to this page?</p><div className={styles.actions}><button type="button" disabled={(writing.note.length + importText.length + 2) > DAILY_JOURNAL_MAX_LENGTH} onClick={() => { writing.setNote([writing.note, importText].filter(Boolean).join("\n\n")); setImportText(null); }}>Append to page</button><button type="button" onClick={() => setImportText(null)}>Cancel</button></div></div>}</div>
        </CheckInSection>
      <EveningJournalSection day={day} records={data.dailyCheckIns} />
      </div>
    </ResponsiveModal>
  </>;
}
