/** One automatic library notice per journal, browser and 06:00 tracking day. */
export const medicationHistoryNoticeId = "medication-history-policy";
const shown = new Map<string, string>();

/** Call inside the journal's browser lock so simultaneous library tabs cannot
 * both claim the day. Keep a visit-local fallback when storage is unavailable. */
export function claimMedicationHistoryNotice(
  scope: string,
  day: string,
  storage: () => Pick<Storage, "getItem" | "setItem">,
) {
  if (shown.get(scope) === day) return false;
  const key = medicationHistoryNoticeId + ":" + scope;
  try {
    const device = storage();
    if (device.getItem(key) === day) {
      shown.set(scope, day);
      return false;
    }
    device.setItem(key, day);
  } catch {
    // Private browsing or a full device can still deduplicate this visit.
  }
  shown.set(scope, day);
  return true;
}
