import type { DailyCheckInPeriod } from "@/features/check-ins/lib/daily-check-in";

/** Private, exportable revision history; never contains model credentials. */
export type JournalEditingRevision = {
  id: string;
  day: string;
  period: DailyCheckInPeriod;
  policy: string;
  sourceHash: string;
  outputHash: string;
  originalNote: string;
  editedNote: string;
  sourceUpdatedAt: string;
  appliedUpdatedAt: string;
  reviewedAt: string;
  restoredAt?: string;
};

export type JournalEditingReport = {
  reviewed: number;
  changed: number;
  skipped: number;
  failed: number;
  remaining: number;
  busy: boolean;
};

export const defaultReviewPreferences = { enabled: true, automatic: false, includeCheckIns: false };
export type ReviewPart = "summary" | "writing" | "both";
export type ReviewPreferences = typeof defaultReviewPreferences & {
  dailyAction?: ReviewPart | "suggest";
  applyFrom?: string;
};
export type JournalSuggestion = {
  sourceHash: string;
  outputHash: string;
  markdown: string;
  summary: string;
  dismissed?: boolean;
};

export type JournalEditingState = {
  preferences?: ReviewPreferences;
  headlines?: Record<string, { hash: string; title?: string; owner?: string; until?: number }>;
  suggestions?: Record<string, JournalSuggestion>;
  revisions: JournalEditingRevision[];
  /** Safe retry metadata only; failed model output is never retained. */
  failures?: {
    day: string;
    period: DailyCheckInPeriod;
    sourceHash: string;
    attempts: number;
    retryAfter: string;
  }[];
  lease?: { id: string; expiresAt: string };
  lastRun?: JournalEditingReport & { finishedAt: string };
};
