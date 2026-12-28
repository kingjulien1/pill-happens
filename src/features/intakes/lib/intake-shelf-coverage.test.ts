import assert from "node:assert/strict";
import { test } from "node:test";
import { shelfCoverage } from "./intake-shelf-coverage";

test("overlapping locks count library medications once and prefer their current type over an old intake", () => {
  assert.deepEqual(
    shelfCoverage([
      { id: "a", categories: ["sleep-aid", "antipsychotic"], form: "tablet" },
      { id: "b", categories: ["sleep-aid"], form: "tablet" },
      { id: "a", form: "capsule" },
      { id: "removed", form: "capsule" },
    ]),
    { medications: 3, categories: 2, types: 2 },
  );
});

test("draft coverage ignores empty selections and respects explicit and legacy labels", () => {
  assert.deepEqual(
    shelfCoverage([
      { id: "", form: "tablet" },
      { id: "a", isBenzodiazepine: true, isOpioid: true },
      { id: "b", categories: [], isOpioid: true },
      { id: "c", categories: ["opioid"] },
    ]),
    { medications: 3, categories: 2, types: 0 },
  );
});
