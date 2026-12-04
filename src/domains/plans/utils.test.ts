/// <reference types="node" />

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ChapterRef, PlanProgress, ReadingPlan } from "./types.ts";
import { activePlans, completeDay, currentDay, planDayStart, planFacts, planStatus, planSummary } from "./utils.ts";

const ranges: ReadingPlan = {
  id: "ranges", title: "Ranges", caption: "", description: "", image: "", duration: 2, commitment: 3,
  days: [[{ chapter: "JHN.3", from: "1", to: "5" }], [{ chapter: "JHN.3", from: "16", to: "21" }, "PSA.23"]],
};

test("range completion is isolated within a chapter and retains existing chapter progress", () => {
  const entry: PlanProgress = { startedAt: "T0", updatedAt: "T0", done: { "JHN.3": "old" }, finishedAt: null, resume: null };
  assert.equal(currentDay(ranges, entry), 1);
  const first = completeDay(ranges, entry, 1, "T1");
  assert.equal(currentDay(ranges, first), 2);
  assert.equal(first.done["JHN.3:1-5"], "T1");
  assert.equal(first.done["JHN.3:16-21"], undefined);
  assert.equal(first.done["JHN.3"], "old");
  assert.equal(completeDay(ranges, first, 1, "T2"), first);
  const finished = completeDay(ranges, first, 2, "T2");
  assert.equal(finished.finishedAt, "T2");
  assert.equal(finished.done["PSA.23"], "T2");
  assert.equal(planSummary(ranges, first, (b) => b).currentDayLabel, "Jour 2 : JHN 3:16–21, PSA 23");
});

test("resume picks the correct separated range of the same chapter, or the first unfinished assignment", () => {
  const plan: ReadingPlan = { ...ranges, duration: 1, days: [[...ranges.days[0], ...ranges.days[1]]] };
  const entry: PlanProgress = { startedAt: "T0", updatedAt: "T0", done: {}, finishedAt: null, resume: "JHN.3.18" };
  assert.deepEqual(planDayStart(plan, entry, 1), { chapter: 1, verse: "18" });
  assert.deepEqual(planDayStart(plan, { ...entry, resume: "JHN.3.10" }, 1), { chapter: 0, verse: null });
  assert.deepEqual(planDayStart(plan, { ...entry, resume: "JHN.3.30", done: { "JHN.3:1-5": "T1" } }, 1), { chapter: 1, verse: null });
});

const T0 = "2026-12-01T08:00:00.000Z";

function makePlan(id: string, duration: number, commitment = 5): ReadingPlan {
  const days = Array.from({ length: duration }, (_, i) => [`JHN.${i + 1}` as ChapterRef]);
  return { id, image: "", title: "Commencer par Jean", caption: "", description: "", duration, commitment, days };
}

const plan = makePlan("p", 21);

function doneThrough(n: number, extra: Partial<PlanProgress> = {}): PlanProgress {
  const done: Record<string, string> = {};
  for (let i = 1; i <= n; i++) done[`JHN.${i}`] = T0;
  return { startedAt: T0, done, finishedAt: null, updatedAt: T0, resume: null, ...extra };
}

/** Day 1 reads two chapters, day 2 one. */
const twoDay: ReadingPlan = { ...makePlan("t", 2), days: [["JHN.1", "JHN.2"], ["JHN.3"]] };

describe("planStatus", () => {
  test("no progress means not started", () => {
    assert.equal(planStatus(plan, undefined), "not-started");
  });
  test("some days done and no finishedAt means active", () => {
    assert.equal(planStatus(plan, doneThrough(4)), "active");
  });
  test("finishedAt set means finished", () => {
    assert.equal(planStatus(plan, doneThrough(4, { finishedAt: T0 })), "finished");
  });
  test("every day done counts as finished even without finishedAt", () => {
    assert.equal(planStatus(plan, doneThrough(21)), "finished");
  });
});

describe("activePlans", () => {
  const catalogue = new Map(["a", "b", "c"].map((id) => [id, makePlan(id, 21)]));
  const lookup = (id: string) => catalogue.get(id);

  test("newest first, skipping finished plans and plans no longer in the catalogue", () => {
    const progress = {
      a: doneThrough(1, { updatedAt: "2026-12-01T09:00:00.000Z" }),
      b: doneThrough(1, { updatedAt: "2026-12-01T10:00:00.000Z" }),
      c: doneThrough(1, { finishedAt: T0, updatedAt: "2026-12-01T11:00:00.000Z" }),
      gone: doneThrough(1, { updatedAt: "2026-12-01T12:00:00.000Z" }),
    };
    assert.deepEqual(activePlans(progress, lookup).map((r) => r.plan.id), ["b", "a"]);
  });
  test("same updatedAt falls back to plan id order", () => {
    const progress = { b: doneThrough(1), a: doneThrough(1) };
    assert.deepEqual(activePlans(progress, lookup).map((r) => r.plan.id), ["a", "b"]);
  });
});

describe("planSummary", () => {
  const bookName = (code: string) => (code === "JHN" ? "Jean" : code);
  const summary = (progress?: PlanProgress, p: ReadingPlan = plan) => planSummary(p, progress, bookName);

  test("before the plan starts: no day, no Oliva stage, no labels", () => {
    assert.deepEqual(summary(undefined), {
      status: "not-started",
      day: null,
      daysDone: 0,
      fraction: 0,
      stage: null,
      dayLabel: null,
      todayLabel: null,
      currentDayLabel: null,
    });
  });

  test("an active plan shows its current day, today's chapter and the day's chapters", () => {
    const s = summary(doneThrough(4));
    assert.equal(s.status, "active");
    assert.equal(s.day, 5);
    assert.equal(s.daysDone, 4);
    assert.equal(s.fraction, 4 / 21);
    assert.equal(s.dayLabel, "Jour 5 sur 21");
    assert.equal(s.todayLabel, "Aujourd’hui\u00a0: Jean 5 · 5 min");
    assert.equal(s.currentDayLabel, "Jour 5 : Jean 5");
  });

  test("today's chapter is the current day's first unfinished one; the day label lists them all", () => {
    const s = summary({ ...doneThrough(0), done: { "JHN.1": T0 } }, twoDay);
    assert.equal(s.todayLabel, "Aujourd’hui\u00a0: Jean 2 · 5 min");
    assert.equal(s.currentDayLabel, "Jour 1 : Jean 1, Jean 2");
  });

  test("a finished plan is grown, with no current day (never « Jour null »)", () => {
    for (const progress of [doneThrough(4, { finishedAt: T0 }), doneThrough(21)]) {
      const s = summary(progress);
      assert.equal(s.status, "finished");
      assert.equal(s.stage, 5);
      assert.equal(s.dayLabel, "Plan terminé");
      assert.equal(s.day, null);
      assert.equal(s.todayLabel, null);
      assert.equal(s.currentDayLabel, null);
    }
  });

  test("the plan's Oliva sprouts on the first day done, then grows over thirds of the plan", () => {
    const expected: [number, number][] = [
      [0, 1], [1, 2], [6, 2], [7, 3], [13, 3], [14, 4], [20, 4],
    ];
    for (const [days, stage] of expected) assert.equal(summary(doneThrough(days)).stage, stage, `${days} days done`);
    const short = makePlan("s", 5);
    assert.deepEqual([0, 1, 2, 3, 4].map((n) => summary(doneThrough(n), short).stage), [1, 2, 3, 3, 4]);
  });
});

describe("planFacts", () => {
  test("length, daily reading and the VoiceOver label", () => {
    assert.deepEqual(planFacts(plan), {
      duration: "21 jours",
      commitment: "5 min par jour",
      length: "21 jours · 5 min par jour",
      accessibilityLabel: "Commencer par Jean, 21 jours, 5 minutes par jour",
    });
  });
  test("one day and one minute are singular", () => {
    const facts = planFacts(makePlan("one", 1, 1));
    assert.equal(facts.length, "1 jour · 1 min par jour");
    assert.equal(facts.accessibilityLabel, "Commencer par Jean, 1 jour, 1 minute par jour");
  });
});

describe("completeDay", () => {
  test("adds every chapter of the day, even if none was read verse by verse", () => {
    const next = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.deepEqual(next.done, { "JHN.1": "T1", "JHN.2": "T1" });
    assert.equal(next.updatedAt, "T1");
    assert.equal(next.finishedAt, null);
  });
  test("arriving again changes nothing (same object)", () => {
    const once = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.equal(completeDay(twoDay, once, 1, "T2"), once);
  });
  test("the last remaining day finishes the plan", () => {
    const once = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.equal(completeDay(twoDay, once, 2, "T2").finishedAt, "T2");
  });
  test("a finished plan or a day out of range is left as is", () => {
    const finished = doneThrough(21, { finishedAt: T0 });
    assert.equal(completeDay(plan, finished, 21, "T1"), finished);
    const entry = doneThrough(0);
    assert.equal(completeDay(plan, entry, 0, "T1"), entry);
    assert.equal(completeDay(plan, entry, 22, "T1"), entry);
  });
});

describe("planDayStart", () => {
  test("resumes on the plan's own verse when it is in today's chapters", () => {
    assert.deepEqual(planDayStart(twoDay, doneThrough(0, { resume: "JHN.2.7" }), 1), { chapter: 1, verse: "7" });
  });
  test("ignores a resume point from another day", () => {
    assert.deepEqual(planDayStart(twoDay, doneThrough(0, { resume: "JHN.3.4" }), 1), { chapter: 0, verse: null });
  });
  test("opens on the day's first unfinished chapter", () => {
    const entry = { ...doneThrough(0), done: { "JHN.1": T0 } };
    assert.deepEqual(planDayStart(twoDay, entry, 1), { chapter: 1, verse: null });
  });
  test("missing resume opens on the first verse", () => {
    const legacy: Partial<PlanProgress> = { ...doneThrough(0) };
    delete legacy.resume;
    assert.deepEqual(planDayStart(twoDay, legacy as PlanProgress, 2), { chapter: 0, verse: null });
  });
  test("planDayStart reopens on a lettered resume verse", () => {
    const esther: ReadingPlan = { ...makePlan("esther", 1), days: [["EST.4" as ChapterRef]] };
    assert.deepEqual(planDayStart(esther, doneThrough(0, { resume: "EST.4.17a" }), 1), { chapter: 0, verse: "17a" });
  });
  test("planDayStart ignores a malformed resume", () => {
    const esther: ReadingPlan = { ...makePlan("esther", 1), days: [["EST.4" as ChapterRef]] };
    assert.deepEqual(planDayStart(esther, doneThrough(0, { resume: "EST.4.x" }), 1), { chapter: 0, verse: null });
  });
});
