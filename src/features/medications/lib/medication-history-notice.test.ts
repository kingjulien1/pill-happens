import assert from "node:assert/strict";
import test from "node:test";
import { dayKey } from "@/lib/domain";
import { claimMedicationHistoryNotice } from "./medication-history-notice";

test("the library notice resets at 06:00 in the journal timezone, including the DST transition", () => {
  const values = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  const claim = (instant: string, scope = "library") =>
    claimMedicationHistoryNotice(
      scope,
      dayKey(instant, "Europe/Vienna"),
      storage,
    );
  assert.equal(claim("2026-03-28T22:30Z"), true);
  assert.equal(claim("2026-03-29T03:59Z"), false);
  assert.equal(claim("2026-03-29T04:00Z"), true);
  assert.equal(claim("2026-03-29T04:01Z"), false);
  assert.equal(claim("2026-03-29T04:01Z", "other"), true);
  values.set("medication-history-policy:reloaded", "2026-03-29");
  assert.equal(claim("2026-03-29T04:01Z", "reloaded"), false);
});
