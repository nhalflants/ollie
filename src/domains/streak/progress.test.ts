/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";

import { createStreakProgress, growthStage, readingDayKey, shiftDay, summarizeStreak, weekKeys } from "./progress.ts";

function fixture() {
  const saved = new Map<string, string>();
  const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); } };
  return { store: createStreakProgress(storage), storage };
}

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour);

test("five distinct settled verse encounters qualify one reading day across sessions", () => {
  const { store, storage } = fixture();
  for (let id = 1; id <= 4; id++) store.recordEncounter(`JHN.3.${id}`, at(4));
  store.recordEncounter("JHN.3.1", at(4)); // second feed, same canonical verse
  assert.equal(summarizeStreak(store.get(), at(4)).todayCount, 4);
  assert.equal(summarizeStreak(store.get(), at(4)).currentRun, 0);
  store.recordEncounter("JHN.3.5", at(4));
  store.recordEncounter("JHN.3.6", at(4));
  assert.equal(summarizeStreak(store.get(), at(4)).currentRun, 1);
  assert.equal(summarizeStreak(createStreakProgress(storage).get(), at(4)).totalDays, 1);
  store.recordEncounter("JHN.3.1", at(5)); // reread on another day counts
  assert.equal(summarizeStreak(store.get(), at(5)).todayCount, 1);
});

test("strict run uses yesterday until today qualifies, then breaks after a missed day", () => {
  const { store } = fixture();
  for (const day of [1, 2, 4]) for (let id = 1; id <= 5; id++) store.recordEncounter(`GEN.1.${id}`, at(day));
  assert.equal(summarizeStreak(store.get(), at(2)).currentRun, 2);
  assert.equal(summarizeStreak(store.get(), at(3)).currentRun, 2);
  assert.equal(summarizeStreak(store.get(), at(4)).currentRun, 1);
  assert.equal(summarizeStreak(store.get(), at(6)).currentRun, 0);
  assert.equal(summarizeStreak(store.get(), at(6)).bestRun, 2);
  assert.equal(summarizeStreak(store.get(), at(6)).totalDays, 3);
});

test("reading days follow local midnight and calendar adjacency survives DST", () => {
  assert.equal(readingDayKey(new Date(2026, 11, 3, 23, 59)), "2026-12-03");
  assert.equal(readingDayKey(new Date(2026, 11, 4, 0, 0)), "2026-12-04");
  assert.equal(readingDayKey(new Date(2026, 11, 4, 4, 59)), "2026-12-04");
  const { store } = fixture();
  store.recordEncounter("JHN.3.16", new Date(2026, 11, 3, 23, 59));
  store.recordEncounter("JHN.3.16", new Date(2026, 11, 4, 0, 0));
  assert.deepEqual(store.get().days, {
    "2026-12-03": ["JHN.3.16"],
    "2026-12-04": ["JHN.3.16"],
  });
  assert.equal(shiftDay("2026-03-29", 1), "2026-03-30");
  assert.equal(shiftDay("2026-10-25", -1), "2026-10-24");
  assert.deepEqual(weekKeys("2026-12-04"), ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
});

test("corrupt history starts empty", () => {
  const store = createStreakProgress({ getItem: () => "{bad", setItem: () => {} });
  assert.equal(summarizeStreak(store.get(), at(4)).totalDays, 0);
});

test("Oliva grows with total reading days: sprout after the first, then 7, 30 and 100", () => {
  const expected: [number, number][] = [[0, 1], [1, 2], [6, 2], [7, 3], [29, 3], [30, 4], [99, 4], [100, 5], [365, 5]];
  for (const [days, stage] of expected) assert.equal(growthStage(days), stage, `${days} days`);
});
