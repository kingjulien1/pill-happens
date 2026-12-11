"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import {
  BookOpenText,
  Check,
  BookMarked,
  Dices,
  LibraryBig,
  Feather,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/features/notifications/journal-toast";

import {
  ReflectionDialog,
  type ReflectionDraftStatus,
} from "./reflection-dialog";
import type { ReflectionSaveControls } from "./use-reflection-save";
import { ActionIcon } from "@/components/icons/action-icon";
import { getIntakeActionThemeStyle } from "@/lib/design/action-button-system";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { TodayActionButton } from "@/components/buttons/today-action-button";

import { useJournalState } from "@/providers/journal-provider";
import { reflectionStats } from "./lib/reflection-writing";
import { JOURNAL_LIBRARY_MIN_WORDS } from "./lib/journal-library";
import type { DailyCheckInPeriod } from "@/features/check-ins/lib/daily-check-in";
import { MarkdownMark } from "@/components/icons/markdown-mark";
import styles from "./daily-reflection-editor.module.css";
import { ReflectionWritingHelp } from "./reflection-writing-help";

const numberFormat = new Intl.NumberFormat("en-GB");
const starters = [
  "What’s one small thing you’d like to remember about today?",
  "What’s taking up more room in your head than it pays rent for?",
  "Which detail would a photo of today miss?",
  "Who or what made something a little easier?",
  "What deserves a second try with slightly better instructions?",
  "What would you tell a friend about today that you’d leave off a to-do list?",
  "If today came with a footnote, what would it say?",
];

function JournalTool({
  label,
  children,
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button {...props} type="button" className={styles.tool}>
      <span className={styles.toolIcon} aria-hidden="true">
        {children}
      </span>
      <span>{label}</span>
    </button>
  );
}

function JournalPageCue({
  day,
  stats,
  hasWriting,
  disabled,
}: {
  day: string;
  stats: ReturnType<typeof reflectionStats>;
  hasWriting: boolean;
  disabled: boolean;
}) {
  const [promptIndex, setPromptIndex] = useState(
    () => Number(day.slice(-2)) % starters.length,
  );
  const CueIcon = hasWriting ? BookOpenText : Feather;

  return (
    <div className={styles.cue} data-journal-snapshot>
      <h4 className={styles.cueTitle}>
        <CueIcon size={16} aria-hidden="true" />
        {hasWriting ? "Your opening lines" : "A place to start"}
      </h4>
      {hasWriting ? (
        <>
          <span className={styles.cueMeta}>
            {numberFormat.format(stats.paragraphs)}{" "}
            {stats.paragraphs === 1 ? "paragraph" : "paragraphs"}
          </span>
          {stats.excerpt ? (
            <blockquote className={styles.passage}>{stats.excerpt}</blockquote>
          ) : (
            <p className={styles.passage}>
              Open the editor to see your formatting.
            </p>
          )}
        </>
      ) : (
        <>
          <JournalTool
            label="New prompt"
            disabled={disabled}
            onClick={() =>
              setPromptIndex((index) => (index + 1) % starters.length)
            }
          >
            <Dices size={17} />
          </JournalTool>
          <p className={styles.passage} aria-live="polite">
            {starters[promptIndex]}
          </p>
        </>
      )}
    </div>
  );
}

/** Both check-ins use this same body and the same daily writing draft. */
export function DailyReflectionEditor({
  id,
  value,
  onChange,
  disabled,
  day,
  period = "evening",
  open,
  onOpenChange,
  draftStatus,
  savedAt,
  saving,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  day: string;
  period?: DailyCheckInPeriod;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draftStatus?: ReflectionDraftStatus;
  savedAt?: string;
  saving: ReflectionSaveControls;
}) {
  const launcher = useRef<HTMLButtonElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFinished, setRefreshFinished] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const refreshPending = useRef(false);
  const refreshToast = useRef<string | number | null>(null);
  const refreshReset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(false);
  const {
    data,
    refresh,
    error: journalError,
    busy,
    notificationScope,
  } = useJournalState();
  const stats = useMemo(() => reflectionStats(value), [value]);
  const hasWriting = Boolean(value.trim());
  const libraryWordCount = JOURNAL_LIBRARY_MIN_WORDS + 1;
  const wordsToLibrary = libraryWordCount - stats.words;
  const refreshLocked =
    disabled || busy || saving.status === "saving" || refreshing;
  const refreshError = Boolean(journalError) || refreshFailed;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (refreshReset.current) clearTimeout(refreshReset.current);
      if (refreshToast.current !== null) toast.dismiss(refreshToast.current);
    };
  }, []);

  // Provider.refresh resolves after updating its error state, including on failure.
  // Use the committed result rather than claiming success from Promise<void>.
  useEffect(() => {
    if (!refreshFinished || refreshToast.current === null) return;
    const toastId = refreshToast.current;
    refreshToast.current = null;
    if (refreshError)
      toast.error("Saved records could not be loaded · Current writing kept", {
        journalScope: notificationScope,
        id: toastId,
        heading: "Refresh not confirmed.",
        details: {
          paragraphs: [
            "The latest saved journal could not be loaded. Your current writing has not been replaced. Check your connection, then use Refresh Journal to try again.",
          ],
          links: [{ label: "Drafts and saving", href: "/guide#daily-log" }],
          footer:
            "Refreshing reads saved records; it does not submit the check-in form.",
        },
      });
    else
      toast.success("Latest saved records loaded · Current writing kept", {
        journalScope: notificationScope,
        id: toastId,
        heading: "Journal refreshed.",
        details: {
          paragraphs: [
            "The latest saved records have been loaded. Your current writing stays in the editor, ready for you to continue.",
          ],
          links: [
            { label: "Browse your journals", href: "/journal" },
            { label: "Drafts and saving", href: "/guide#daily-log" },
          ],
          footer:
            "Use the writing editor’s save status to check whether your latest words have been saved.",
        },
      });
  }, [refreshFinished, refreshError, notificationScope]);

  const refreshJournal = async () => {
    if (refreshLocked || refreshPending.current) return;
    refreshPending.current = true;
    if (refreshReset.current) clearTimeout(refreshReset.current);
    setRefreshing(true);
    setRefreshFinished(false);
    setRefreshFailed(false);
    refreshToast.current = toast.loading(
      "Loading saved records · Your editor stays in place",
      {
        journalScope: notificationScope,
        persistence: false,
        heading: "Refreshing your journal…",
        details: {
          paragraphs: [
            "Loading the latest saved records. Your writing stays in place while the journal checks for updates.",
          ],
          footer: "This refresh does not submit the check-in form.",
        },
      },
    );
    try {
      await refresh();
    } catch {
      if (mounted.current) setRefreshFailed(true);
    } finally {
      refreshPending.current = false;
      if (mounted.current) {
        setRefreshing(false);
        setRefreshFinished(true);
        refreshReset.current = setTimeout(() => {
          setRefreshFinished(false);
          setRefreshFailed(false);
        }, 2_400);
      }
    }
  };

  const hasSyncUpdate = saving.status !== "saved" && (hasWriting || savedAt);
  const refreshLabel = refreshing
    ? "Refreshing journal"
    : refreshFinished
      ? refreshError
        ? "Refresh failed. Try again"
        : "Journal refreshed"
      : "Refresh journal";

  return (
    <section
      className={styles.editor}
      style={journalDashboardPaint(data?.medications ?? [])}
      aria-label="Daily journal writing"
      data-journal-card
      data-journal-period={period}
    >
      <JournalPageCue
        key={day}
        day={day}
        stats={stats}
        hasWriting={hasWriting}
        disabled={disabled}
      />
      <ReflectionDialog
        id={id}
        value={value}
        onChange={onChange}
        disabled={disabled}
        day={day}
        period={period}
        open={open}
        onOpenChange={onOpenChange}
        draftStatus={draftStatus}
        savedAt={savedAt}
        saving={saving}
        stats={stats}
        launcherRef={launcher}
        launcher={
          <TodayActionButton
            ref={launcher}
            type="button"
            data-intake-paint="satin"
            className="intake-primary-cta w-full"
            disabled={disabled}
            style={{
              ...getIntakeActionThemeStyle(),
              height: 72,
              minHeight: 72,
            }}
            data-journal-write
          >
            <span className="intake-primary-row">
              <span className="intake-primary-copy">
                <span className="intake-primary-label">
                  <MarkdownMark
                    size={hasWriting ? 26 : 21}
                    className={hasWriting ? "size-[26px]" : undefined}
                    aria-hidden="true"
                  />
                  <span>{hasWriting ? "Keep Writing" : "Start Writing"}</span>
                </span>
                <span className="intake-primary-dot" aria-hidden="true">
                  ·
                </span>
                <span className="intake-primary-aside">Pen it</span>
              </span>
              <ActionIcon name="next" className="intake-primary-next" />
            </span>
          </TodayActionButton>
        }
      />
      <div className={styles.guidance} data-journal-guidance>
        {hasSyncUpdate && (
          <p className={styles.syncStatus} role="status">
            {draftStatus === "error" || draftStatus === "memory"
              ? "Keep this window open until your writing syncs."
              : saving.message}
          </p>
        )}
        <p>
          In the editor, type <strong>@</strong> to link a medication or{" "}
          <strong>/</strong> to link a day. Your writing saves as you go. Close
          the editor to return here, then use <strong>Save Check-In</strong> for
          your other answers.
        </p>
      </div>
      <div className={styles.captionRow}>
        <div
          className={styles.stats}
          role="group"
          aria-label="Reflection statistics"
          data-journal-stats
        >
          <div className={styles.stat} data-journal-stat="words">
            <strong>{numberFormat.format(stats.words)}</strong>
            <span>{stats.words === 1 ? "word" : "words"}</span>
          </div>
          <div className={styles.stat} data-journal-stat="characters">
            <strong>{numberFormat.format(stats.characters)}</strong>
            <span>{stats.characters === 1 ? "character" : "characters"}</span>
          </div>
        </div>
        <div className={styles.tools}>
          <JournalTool
            ref={helpButton}
            label="Writing tips"
            aria-haspopup="dialog"
            disabled={disabled}
            onClick={() => setHelpOpen(true)}
          >
            <BookMarked size={17} />
          </JournalTool>
          <JournalTool
            label="Refresh"
            onClick={() => void refreshJournal()}
            disabled={refreshLocked}
            aria-label={refreshLabel}
            title={`${refreshLabel} · keeps your current writing`}
            aria-busy={refreshing}
            data-journal-refresh
            data-refresh-state={
              refreshing
                ? "pending"
                : refreshFinished
                  ? refreshError
                    ? "error"
                    : "success"
                  : "idle"
            }
          >
            {refreshFinished && !refreshError ? (
              <Check className="size-4" strokeWidth={2.3} aria-hidden="true" />
            ) : (
              <RefreshCw
                className="size-4"
                strokeWidth={2.1}
                aria-hidden="true"
              />
            )}
          </JournalTool>
        </div>
      </div>
      <div className={styles.libraryNote}>
        <LibraryBig size={15} aria-hidden="true" />
        <p>
          {stats.words === 0
            ? `Even a one-line entry stays with its day. Saved pages of ${libraryWordCount} words or more also appear in your Journal library.`
            : wordsToLibrary > 0
              ? `You can revisit this entry from its day. With ${wordsToLibrary} more ${wordsToLibrary === 1 ? "word" : "words"}, the saved page will also appear in your Journal library.`
              : "Once saved, you can find this page in your Journal library by its date, title, or a phrase you remember."}
        </p>
      </div>
      <ReflectionWritingHelp
        open={helpOpen}
        onOpenChange={setHelpOpen}
        returnFocus={helpButton}
      />
    </section>
  );
}
