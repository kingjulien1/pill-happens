import { dailyJournalForDay, dailyJournalPages } from "@/features/journal/lib/daily-journal";
import { saveDayWriting } from "./daily-journal";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { dayKey, isValidDayKey, type AppData } from "@/lib/domain";
import { DAILY_REFLECTION_MAX_LENGTH, getCheckInPeriod, type DailyCheckIn } from "@/features/check-ins/lib/daily-check-in";
import { defaultReviewPreferences } from "@/features/journal/lib/journal-editing";
import type {
  JournalEditingReport,
  JournalEditingRevision,
} from "@/features/journal/lib/journal-editing";
import {
  createJournalReferenceAliases,
  findTypedJournalReferences,
} from "@/features/journal/lib/journal-reference-markdown";
import {
  journalCalendarHref,
  parseJournalCalendarReference,
} from "@/features/journal/lib/journal-mentions";
import type {
  JournalEnhancementContent,
  JournalEnhancementInput,
  JournalEnhancementReference,
} from "@/features/journal/lib/journal-enhancement";
import {
  JournalEnhancementValidationError,
  validateJournalEnhancement,
  applyJournalReview,
  type JournalEnhancementCandidate,
} from "@/features/journal/lib/journal-enhancement";
import { formatJournalEntryHeading } from "@/features/journal/lib/journal-entry-template";
import type { JournalRepository, Query } from "./journal-repository";
import { isJournalId } from "./security";

export const JOURNAL_EDITING_POLICY = "journal-polish-v1";
export const JOURNAL_EDITING_LEASE_MS = 10 * 60_000;
export const JOURNAL_EDITING_BUDGET_MS = 240_000;
export const JOURNAL_EDITING_BATCH_SIZE = 8;
type Repository = Pick<JournalRepository, "readState" | "mutateState">;
type Generator = (
  input: JournalEnhancementInput,
) => Promise<JournalEnhancementContent>;

export function journalNoteHash(note: string) {
  return createHash("sha256").update(note).digest("hex");
}

/** Cron is deliberately independent of browser sessions and fails closed. */
export function journalEditingAuthorized(
  authorization: string | null,
  secret?: string,
) {
  if (!secret || secret.length < 32 || !authorization) return false;
  const supplied = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);
  return (
    supplied.length === expected.length && timingSafeEqual(supplied, expected)
  );
}

/** Return only IDs with explicit owner enrollment, oldest run first. */
export async function builtInReviewTargets(query: Query): Promise<string[]> {
  const rows = await query(`SELECT id FROM pill_happens_state
    WHERE data->'journalEditing'->'preferences' @> '{"enabled":true,"automatic":true}'::jsonb
      AND data->'journalEditing'->'preferences'->>'applyFrom' IS NOT NULL
    ORDER BY data->'journalEditing'->'lastRun'->>'finishedAt' NULLS FIRST, id`);
  return rows.map(row => row.id).filter(isJournalId);
}

const escapePattern = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Existing app destinations only; relative dates are anchored to the written day. */
export function journalEditingContext(
  state: AppData,
  entry: DailyCheckIn,
): JournalEnhancementInput {
  const aliases = createJournalReferenceAliases(state);
  const references: JournalEnhancementReference[] = [];
  for (const [label, destinations] of aliases) {
    if (destinations.size !== 1) continue;
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapePattern(label)}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    for (const match of entry.note.matchAll(pattern))
      references.push({ label: match[0], href: [...destinations][0] });
  }
  for (const reference of findTypedJournalReferences(
    entry.note,
    aliases,
    entry.day,
    entry.day,
  ))
    references.push({ label: reference.label, href: reference.href });
  const calendar =
    /(?<![\p{L}\p{N}])(?:today|yesterday|day before yesterday|two days ago|this week|last week|\d{4}-\d{2}-\d{2}|\d{4}-?w\d{1,2}|\d{1,2}[./]\d{1,2}[./]\d{4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+\d{4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?)(?![\p{L}\p{N}])/giu;
  for (const match of entry.note.matchAll(calendar)) {
    const reference = parseJournalCalendarReference(
      match[0],
      entry.day,
      entry.day,
    );
    if (reference)
      references.push({
        label: match[0],
        href: journalCalendarHref(reference),
      });
  }
  return {
    ...(state.journalEditing?.preferences?.includeCheckIns ? {
      checkIns: (state.dailyCheckIns ?? []).filter(record => record.day === entry.day).map(record => ({
        period: getCheckInPeriod(record), moods: record.moods, sleepHours: record.sleepHours, helped: record.helped,
      })),
    } : {}),
    note: entry.note,
    day: entry.day,
    timezone: state.settings.timezone,
    medications: state.medications
      .filter((medication) =>
        [medication.name, medication.activeIngredient ?? ""].some(
          (label) =>
            label.trim() &&
            new RegExp(
              `(?<![\\p{L}\\p{N}])${escapePattern(label)}(?![\\p{L}\\p{N}])`,
              "iu",
            ).test(entry.note),
        ),
      )
      .map(({ id, name, activeIngredient }) => ({
        id,
        name,
        activeIngredient,
      })),
    allowedReferences: references,
  };
}

function alreadyReviewed(state: AppData, entry: DailyCheckIn) {
  const hash = journalNoteHash(entry.note);
  return (
    state.journalEditing?.revisions.some(
      (revision) =>
        revision.policy === JOURNAL_EDITING_POLICY &&
        revision.day === entry.day &&
        revision.period === getCheckInPeriod(entry) &&
        (revision.restoredAt
          ? revision.sourceHash === hash
          : revision.outputHash === hash),
    ) ?? false
  );
}

/** Full local catalog guards facts without sending unrelated medication names. */
function validateResult(
  state: AppData,
  entry: DailyCheckIn,
  result: JournalEnhancementContent,
) {
  const prefix = `${formatJournalEntryHeading(entry.day)} ${result.summary}\n\n`;
  if (
    typeof result.markdown !== "string" ||
    !result.markdown.startsWith(prefix)
  )
    throw new JournalEnhancementValidationError("structure");
  return validateJournalEnhancement(
    { ...journalEditingContext(state, entry), medications: state.medications },
    {
      body: result.markdown.slice(prefix.length),
      summary: result.summary,
    },
  );
}

function automaticReviewEnabled(state: AppData) {
  const prefs = state.journalEditing?.preferences ?? defaultReviewPreferences;
  return prefs.enabled && prefs.automatic;
}

function dailyAction(state: AppData, entry: DailyCheckIn) {
  const prefs = state.journalEditing?.preferences;
  // Opting in covers this tracking day and later edits, not an untouched archive.
  if (!prefs?.applyFrom || (entry.day < dayKey(prefs.applyFrom, state.settings.timezone) && entry.updatedAt < prefs.applyFrom)) return "suggest";
  return prefs.dailyAction ?? "suggest";
}

function hasCurrentSuggestion(state: AppData, entry: DailyCheckIn) {
  const suggestion = state.journalEditing?.suggestions?.[entry.day];
  if (!suggestion) return false;
  const hash = journalNoteHash(entry.note);
  return suggestion.outputHash === hash || (suggestion.sourceHash === hash && (suggestion.dismissed || dailyAction(state, entry) === "suggest"));
}

function candidates(state: AppData, now: Date, includeDeferred = false, suggestionsOnly = false) {
  const today = dayKey(now, state.settings.timezone);
  return [...dailyJournalPages(state.dailyCheckIns).values()]
    .filter(
      (entry) =>
        isValidDayKey(entry.day) &&
        entry.day < today &&
        (!suggestionsOnly || !state.journalEditing?.preferences?.applyFrom ||
          entry.day >= dayKey(state.journalEditing.preferences.applyFrom, state.settings.timezone) ||
          entry.updatedAt >= state.journalEditing.preferences.applyFrom) &&
        entry.note.length <= DAILY_REFLECTION_MAX_LENGTH &&
        entry.note.replace(/^# [^\n]*--[^\n]*\n?/u, "").trim().length > 0 &&
        !alreadyReviewed(state, entry) &&
        (!suggestionsOnly || !hasCurrentSuggestion(state, entry)) &&
        (includeDeferred ||
          !state.journalEditing?.failures?.some(
            (failure) =>
              failure.day === entry.day &&
              failure.period === getCheckInPeriod(entry) &&
              failure.sourceHash === journalNoteHash(entry.note) &&
              Date.parse(failure.retryAfter) > now.getTime(),
          )),
    )
    .sort(
      (a, b) =>
        (suggestionsOnly ? Number(dailyAction(state, b) !== "suggest") - Number(dailyAction(state, a) !== "suggest") : 0) || a.day.localeCompare(b.day) ||
        getCheckInPeriod(a).localeCompare(getCheckInPeriod(b)),
    );
}

class EditingBusy extends Error {}
class EntryChanged extends Error {}

export class JournalEditingConflict extends Error {}

/** A lease prevents overlapping paid requests; the note CAS prevents stale edits. */
export async function runJournalEditing({
  repository,
  journalId,
  generate,
  now = () => new Date(),
  limit = JOURNAL_EDITING_BATCH_SIZE,
  suggestionsOnly = false,
}: {
  repository: Repository;
  journalId: string;
  generate: Generator;
  now?: () => Date;
  limit?: number;
  suggestionsOnly?: boolean;
}): Promise<JournalEditingReport> {
  if (
    !isJournalId(journalId) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  )
    throw new Error("Invalid journal editing scope.");
  const report: JournalEditingReport = {
    reviewed: 0,
    changed: 0,
    skipped: 0,
    failed: 0,
    remaining: 0,
    busy: false,
  };
  if (suggestionsOnly && !automaticReviewEnabled(await repository.readState(journalId))) return report;
  const started = now().getTime();
  const leaseId = randomUUID();
  let initial: AppData;
  try {
    initial = await repository.mutateState(journalId, (state) => {
      const lease = state.journalEditing?.lease;
      if (lease && Date.parse(lease.expiresAt) > now().getTime())
        throw new EditingBusy();
      state.journalEditing ??= { revisions: [] };
      state.journalEditing.lease = {
        id: leaseId,
        expiresAt: new Date(
          now().getTime() + JOURNAL_EDITING_LEASE_MS,
        ).toISOString(),
      };
    });
  } catch (error) {
    if (error instanceof EditingBusy) return { ...report, busy: true };
    throw error;
  }
  try {
    for (const entry of candidates(initial, now(), false, suggestionsOnly).slice(0, limit)) {
      // Leave room for the provider's45s timeout and a final atomic write.
      if (now().getTime() - started > JOURNAL_EDITING_BUDGET_MS - 60_000) break;
      const current = await repository.readState(journalId);
      if (suggestionsOnly && !automaticReviewEnabled(current)) break;
      const latest = dailyJournalForDay(current.dailyCheckIns, entry.day);
      if (
        !latest ||
        latest.note !== entry.note ||
        latest.updatedAt !== entry.updatedAt ||
        alreadyReviewed(current, latest) ||
        (suggestionsOnly && hasCurrentSuggestion(current, latest))
      ) {
        report.skipped++;
        continue;
      }
      try {
        const context = journalEditingContext(current, latest);
        const contextHash = journalNoteHash(JSON.stringify(context));
        const result = validateResult(current, latest, await generate(context));
        const revisionId = randomUUID();
        const reviewedAt = now().toISOString();
        const timestamp = new Date(
          Math.max(now().getTime(), Date.parse(latest.updatedAt) + 1),
        ).toISOString();
        let applied = false;
        await repository.mutateState(journalId, (state) => {
          if (state.journalEditing?.lease?.id !== leaseId)
            throw new EntryChanged();
          const target = dailyJournalForDay(state.dailyCheckIns, entry.day);
          if (
            !target ||
            target.note !== latest.note ||
            target.updatedAt !== latest.updatedAt ||
            state.settings.timezone !== current.settings.timezone ||
            journalNoteHash(
              JSON.stringify(journalEditingContext(state, target)),
            ) !== contextHash ||
            alreadyReviewed(state, target)
          )
            throw new EntryChanged();
          validateResult(state, target, result);
          let output = result.markdown;
          if (suggestionsOnly) {
            if (!automaticReviewEnabled(state) || hasCurrentSuggestion(state, target)) throw new EntryChanged();
            const part = dailyAction(state, target);
            if (part !== dailyAction(current, latest)) throw new EntryChanged();
            if (part === "suggest") {
              const suggestions = (state.journalEditing!.suggestions ??= {});
              suggestions[target.day] = { ...result, sourceHash: journalNoteHash(target.note), outputHash: journalNoteHash(result.markdown) };
              return;
            }
            output = applyJournalReview(target.day, target.note, result, part);
          }
          const changed = target.note !== output;
          applied = changed;
          const revision: JournalEditingRevision = {
            id: revisionId,
            day: target.day,
            period: getCheckInPeriod(target),
            policy: JOURNAL_EDITING_POLICY,
            sourceHash: journalNoteHash(target.note),
            outputHash: journalNoteHash(output),
            originalNote: target.note,
            editedNote: output,
            sourceUpdatedAt: target.updatedAt,
            appliedUpdatedAt: changed ? timestamp : target.updatedAt,
            reviewedAt,
          };
          state.journalEditing!.revisions.push(revision);
          state.journalEditing!.failures =
            state.journalEditing!.failures?.filter(
              (failure) =>
                failure.day !== target.day ||
                failure.period !== getCheckInPeriod(target),
            );
          if (changed) {
            saveDayWriting(state, { day: target.day, period: getCheckInPeriod(target), sharedJournal: true, note: output, expectedUpdatedAt: target.updatedAt }, new Date(timestamp));
          }
        });
        report.reviewed++;
        if (applied) report.changed++;
      } catch (error) {
        if (error instanceof EntryChanged) report.skipped++;
        else {
          report.failed++;
          await repository.mutateState(journalId, (state) => {
            if (state.journalEditing?.lease?.id !== leaseId) return;
            const target = dailyJournalForDay(state.dailyCheckIns, entry.day);
            if (
              !target ||
              target.note !== latest.note ||
              target.updatedAt !== latest.updatedAt
            )
              return;
            const sourceHash = journalNoteHash(latest.note);
            const previous = state.journalEditing.failures?.find(
              (failure) =>
                failure.day === entry.day &&
                failure.period === getCheckInPeriod(entry) &&
                failure.sourceHash === sourceHash,
            );
            const attempts = (previous?.attempts ?? 0) + 1;
            const delay = Math.min(
              7 * 24 * 60 * 60_000,
              48 * 60 * 60_000 * 2 ** Math.min(attempts - 1, 3),
            );
            state.journalEditing.failures = [
              ...(state.journalEditing.failures ?? []).filter(
                (failure) =>
                  failure.day !== entry.day ||
                  failure.period !== getCheckInPeriod(entry),
              ),
              {
                day: entry.day,
                period: getCheckInPeriod(entry),
                sourceHash,
                attempts,
                retryAfter: new Date(now().getTime() + delay).toISOString(),
              },
            ];
          });
        }
        // No raw source, model output, credentials or error bodies enter logs.
      }
    }
    report.remaining = candidates(
      await repository.readState(journalId),
      now(),
      true,
      suggestionsOnly,
    ).length;
    return report;
  } finally {
    await repository.mutateState(journalId, (state) => {
      if (state.journalEditing?.lease?.id !== leaseId) return;
      delete state.journalEditing.lease;
      state.journalEditing.lastRun = {
        ...report,
        finishedAt: now().toISOString(),
      };
    });
  }
}

/** Restoration changes only this note and rejects an intervening manual edit. */
export function restoreJournalEditingRevision(
  state: AppData,
  revisionId: string,
  now: Date,
) {
  const revision = state.journalEditing?.revisions.find(
    (value) => value.id === revisionId,
  );
  if (!revision || revision.restoredAt)
    throw new JournalEditingConflict(
      "This original is not available to restore.",
    );
  const entry = state.dailyCheckIns?.find(
    (value) =>
      value.day === revision.day && getCheckInPeriod(value) === revision.period,
  );
  if (!entry || journalNoteHash(entry.note) !== revision.outputHash)
    throw new JournalEditingConflict(
      "This journal has changed since the edit. Its current writing was kept.",
    );
  entry.note = revision.originalNote;
  entry.updatedAt = new Date(
    Math.max(now.getTime(), Date.parse(entry.updatedAt) + 1),
  ).toISOString();
  revision.restoredAt = now.toISOString();
}

/** The initial human editing pass gets the same validation and durable originals. */
export function saveReviewedJournalEntry(
  state: AppData,
  input: {
    day: string;
    period: "morning" | "evening";
    expectedHash: string;
    expectedUpdatedAt: string;
    candidate: JournalEnhancementCandidate;
  },
  now: Date,
) {
  const entry = dailyJournalForDay(state.dailyCheckIns, input.day);
  if (!entry || getCheckInPeriod(entry) !== input.period)
    throw new JournalEditingConflict(
      "This journal entry is no longer available.",
    );
  const prior = state.journalEditing?.revisions.find(
    (revision) =>
      revision.day === input.day &&
      revision.period === input.period &&
      revision.sourceHash === input.expectedHash &&
      revision.sourceUpdatedAt === input.expectedUpdatedAt &&
      revision.outputHash === journalNoteHash(entry.note) &&
      !revision.restoredAt,
  );
  if (prior) return;
  if (
    entry.updatedAt !== input.expectedUpdatedAt ||
    journalNoteHash(entry.note) !== input.expectedHash
  )
    throw new JournalEditingConflict(
      "This entry changed while it was being edited. Its current writing was kept.",
    );
  const result = validateJournalEnhancement(
    { ...journalEditingContext(state, entry), medications: state.medications },
    input.candidate,
  );
  const changed = entry.note !== result.markdown;
  const timestamp = new Date(
    Math.max(now.getTime(), Date.parse(entry.updatedAt) + 1),
  ).toISOString();
  const revision: JournalEditingRevision = {
    id: randomUUID(),
    day: entry.day,
    period: input.period,
    policy: JOURNAL_EDITING_POLICY,
    sourceHash: input.expectedHash,
    outputHash: journalNoteHash(result.markdown),
    originalNote: entry.note,
    editedNote: result.markdown,
    sourceUpdatedAt: entry.updatedAt,
    appliedUpdatedAt: changed ? timestamp : entry.updatedAt,
    reviewedAt: now.toISOString(),
  };
  state.journalEditing ??= { revisions: [] };
  state.journalEditing.revisions.push(revision);
  state.journalEditing.failures = state.journalEditing.failures?.filter(
    (failure) =>
      failure.day !== entry.day || failure.period !== getCheckInPeriod(entry),
  );
  if (changed) {
    saveDayWriting(state, { day: entry.day, period: getCheckInPeriod(entry), sharedJournal: true, note: result.markdown, expectedUpdatedAt: entry.updatedAt }, new Date(timestamp));
  }
}
