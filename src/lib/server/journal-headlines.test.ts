import test from "node:test";
import assert from "node:assert/strict";
import { emptyData, type AppData } from "@/lib/domain";
import { journalHeadlines } from "./journal-headlines";
import type { JournalRepository } from "./journal-repository";

test("headlines use only the saved revision, deduplicate concurrent reads and respect review preferences", async () => {
  const day = "2026-12-29",
    revision = day + "T08:00:00Z";
  const state: AppData = {
    ...emptyData(),
    dailyCheckIns: [
      {
        day,
        note: "Met Jo by the river.",
        moods: [],
        energy: null,
        stress: null,
        sleepHours: null,
        helped: "",
        createdAt: revision,
        updatedAt: revision,
      },
    ],
  };
  const repo: Pick<JournalRepository, "readState" | "mutateState"> = {
    async readState() {
      return structuredClone(state);
    },
    async mutateState(_id, write) {
      write(state);
      return structuredClone(state);
    },
  };
  const pages = [{ day, revision }];
  let release!: () => void, started!: () => void;
  const wait = new Promise<void>((r) => (release = r)),
    entered = new Promise<void>((r) => (started = r));
  let calls = 0;
  async function generate(notes: readonly string[]) {
    calls++;
    assert.deepEqual(notes, ["Met Jo by the river."]);
    started();
    await wait;
    return ["A walk with Jo"];
  }
  const first = journalHeadlines(repo, "fixture", pages, generate);
  await entered;
  assert.deepEqual(
    (await journalHeadlines(repo, "fixture", pages, generate)).pending,
    [day],
  );
  release();
  assert.equal((await first).titles[day], "A walk with Jo");
  assert.equal(
    (await journalHeadlines(repo, "fixture", pages, generate)).titles[day],
    "A walk with Jo",
  );
  assert.deepEqual(
    (
      await journalHeadlines(
        repo,
        "fixture",
        [{ day, revision: "stale" }],
        generate,
      )
    ).titles,
    {},
  );
  state.journalEditing!.preferences = {
    enabled: false,
    automatic: false,
    includeCheckIns: false,
  };
  assert.deepEqual(
    (await journalHeadlines(repo, "fixture", pages, generate)).titles,
    {},
  );
  assert.equal(calls, 1);
});
