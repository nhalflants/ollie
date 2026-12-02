/// <reference types="node" />

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ChapterRef, PlanProgress, ReadingPlan } from "./types.ts";
import {
  completeDay,
  dayChapters,
  formatPlanCommitment,
  formatPlanDuration,
  formatPlanLength,
  planAccessibilityLabel,
  planDayStart,
  planStatus,
  activePlans,
  treeStage,
} from "./utils.ts";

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

describe("treeStage", () => {
  test("a 21-day plan moves through stages 1 to 4 as days are done", () => {
    const expected: [number, number][] = [
      [0, 1], [5, 1], [6, 2], [10, 2], [11, 3], [15, 3], [16, 4], [20, 4],
    ];
    for (const [days, stage] of expected) {
      assert.equal(treeStage(plan, doneThrough(days)), stage, `${days} days done`);
    }
  });
  test("a finished plan is grown", () => {
    assert.equal(treeStage(plan, doneThrough(3, { finishedAt: T0 })), 5);
  });
  test("every day done without finishedAt is grown", () => {
    assert.equal(treeStage(plan, doneThrough(21)), 5);
  });
  test("a 5-day plan", () => {
    const short = makePlan("s", 5);
    assert.deepEqual([0, 1, 2, 3, 4].map((n) => treeStage(short, doneThrough(n))), [1, 1, 2, 3, 4]);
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

describe("formatPlanLength", () => {
  test("plural days", () => {
    assert.equal(formatPlanLength(plan), "21 jours · 5 min par jour");
  });
  test("a single day", () => {
    assert.equal(formatPlanLength(makePlan("one", 1, 1)), "1 jour · 1 min par jour");
  });
});

describe("formatPlanDuration", () => {
  test("plural days", () => {
    assert.equal(formatPlanDuration(plan), "21 jours");
  });
  test("a single day", () => {
    assert.equal(formatPlanDuration(makePlan("one", 1, 1)), "1 jour");
  });
});

describe("formatPlanCommitment", () => {
  test("minutes per day", () => {
    assert.equal(formatPlanCommitment(plan), "5 min par jour");
  });
});

describe("dayChapters", () => {
  const bookName = (code: string) => (code === "JHN" ? "Jean" : code);
  test("one chapter", () => {
    assert.equal(dayChapters(["JHN.3"], bookName), "Jean 3");
  });
  test("several chapters", () => {
    assert.equal(dayChapters(["JHN.5", "JHN.6"], bookName), "Jean 5, Jean 6");
  });
});

describe("planAccessibilityLabel", () => {
  test("spells out the length for VoiceOver", () => {
    assert.equal(planAccessibilityLabel(plan), "Commencer par Jean, 21 jours, 5 minutes par jour");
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
