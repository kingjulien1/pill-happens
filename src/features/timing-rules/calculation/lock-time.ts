/**
 * Replay one journal timing rule in Time Taken order. Each scope/target pair owns
 * an independent pair of deadlines. All times are Unix milliseconds, so crossing
 * midnight or a daylight-saving transition has no effect on elapsed time.
 *
 * The deadlines are derived from saved intakes. Replay after a correction, deletion,
 * backfill, or rule change gives the same answer as entering the revised history in
 * order. No timer balance needs to be persisted or decremented in the database.
 */
export interface LockTimes {
  /** Time Taken of the intake that contributed most recently. */
  at: number;
  /** Deadline used for logging, card countdowns and rule detail views. */
  clears: number;
  /** Independent, uncapped projection retained for comparison or future use. */
  uncappedClears: number;
}

/**
 * Apply one matching intake to both balances.
 *
 * @param previous Deadlines immediately after the preceding intake for this rule.
 *   Omit for an empty history. Callers must replay chronologically; ties are valid.
 * @param at Actual Time Taken in epoch milliseconds, independent of creation time.
 * @param minutes Configured interval for one unit, also the maximum limited balance.
 * @param quantity Saved Amount Taken in units (including fractions), independent of
 *   medication strength. The intake form validates this as a positive finite number.
 * @returns Both absolute deadlines, each advanced from its own remaining balance.
 *
 * @example With a 60-minute rule, half a unit at 10:00 clears at 10:30.
 * Another unit at 10:10 carries 20 minutes forward. The limited clock clears
 * at 11:10 and the uncapped clock at 11:30. Later intakes use each clock separately.
 */
export function advanceLockTime(
  previous: LockTimes | undefined,
  at: number,
  minutes: number,
  quantity: number,
): LockTimes {
  const cap = minutes * 60_000;
  const contribution = Math.round(cap * quantity);
  // An expired deadline contributes zero. Waiting past expiry earns no credit.
  const limitedRemaining = Math.max(0, (previous?.clears ?? at) - at);
  const uncappedRemaining = Math.max(0, (previous?.uncappedClears ?? at) - at);
  return {
    at,
    clears: at + Math.min(cap, limitedRemaining + contribution),
    uncappedClears: at + uncappedRemaining + contribution,
  };
}

/** Compact card clock. Round up the last partial second so an active lock never reads 00. */
export function cardCountdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const pad = (value: number) => String(value).padStart(2, "0");
  if (seconds < 60) return pad(seconds);
  if (seconds < 3600)
    return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
  return (
    pad(Math.floor(seconds / 3600)) + ":" + pad(Math.floor(seconds / 60) % 60)
  );
}
