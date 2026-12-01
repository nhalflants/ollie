/// <reference types="node" />

import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ChapterRef, PlanProgress, ReadingPlan } from "./types.ts";
import {
  dayChapters,
  formatPlanLength,
  migrateProgress,
  planAccessibilityLabel,
  planMeta,
  planStatus,
  runningPlans,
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
  return { startedAt: T0, done, finishedAt: null, updatedAt: T0, ...extra };
}

describe("planStatus", () => {
  test("no progress means not started", () => {
    assert.equal(planStatus(plan, undefined), "not-started");
  });
  test("some days done and no finishedAt means running", () => {
    assert.equal(planStatus(plan, doneThrough(4)), "running");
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

describe("runningPlans", () => {
  const catalogue = new Map(["a", "b", "c"].map((id) => [id, makePlan(id, 21)]));
  const lookup = (id: string) => catalogue.get(id);

  test("newest first, skipping finished plans and plans no longer in the catalogue", () => {
    const progress = {
      a: doneThrough(1, { updatedAt: "2026-12-01T09:00:00.000Z" }),
      b: doneThrough(1, { updatedAt: "2026-12-01T10:00:00.000Z" }),
      c: doneThrough(1, { finishedAt: T0, updatedAt: "2026-12-01T11:00:00.000Z" }),
      gone: doneThrough(1, { updatedAt: "2026-12-01T12:00:00.000Z" }),
    };
    assert.deepEqual(runningPlans(progress, lookup).map((r) => r.plan.id), ["b", "a"]);
  });
  test("same updatedAt falls back to plan id order", () => {
    const progress = { b: doneThrough(1), a: doneThrough(1) };
    assert.deepEqual(runningPlans(progress, lookup).map((r) => r.plan.id), ["a", "b"]);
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

describe("dayChapters", () => {
  const bookName = (code: string) => (code === "JHN" ? "Jean" : code);
  test("one chapter", () => {
    assert.equal(dayChapters(["JHN.3"], bookName), "Jean 3");
  });
  test("several chapters", () => {
    assert.equal(dayChapters(["JHN.5", "JHN.6"], bookName), "Jean 5, Jean 6");
  });
});

describe("migrateProgress", () => {
  test("touchedAt becomes updatedAt", () => {
    const migrated = migrateProgress({ startedAt: T0, done: {}, finishedAt: null, touchedAt: "T" });
    assert.equal(migrated.updatedAt, "T");
    assert.equal("touchedAt" in migrated, false);
  });
  test("falls back to startedAt", () => {
    assert.equal(migrateProgress({ startedAt: T0, done: {}, finishedAt: null }).updatedAt, T0);
  });
  test("keeps updatedAt", () => {
    assert.equal(migrateProgress({ startedAt: T0, done: {}, finishedAt: null, updatedAt: "U" }).updatedAt, "U");
  });
});

describe("planMeta", () => {
  test("a plan not started shows its length", () => {
    assert.equal(planMeta(plan, undefined), "21 jours · 5 min par jour");
  });
  test("a running plan shows today's day", () => {
    assert.equal(planMeta(plan, doneThrough(4)), "Jour 5 sur 21");
  });
  test("a finished plan says so", () => {
    assert.equal(planMeta(plan, doneThrough(21, { finishedAt: T0 })), "Terminé");
  });
});

describe("planAccessibilityLabel", () => {
  test("spells out the length for VoiceOver", () => {
    assert.equal(planAccessibilityLabel(plan), "Commencer par Jean, 21 jours, 5 minutes par jour");
  });
});
