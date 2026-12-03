/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import type { DailyReadings, Reading } from "@/domains/daily-readings";

import { formatHour, longDate, otherPlansLabel, partIndex, readingParts, readingRows, readingsCardCopy } from "./utils.ts";

test("no other active plan means no link", () => {
  assert.equal(otherPlansLabel(0), null);
});

test("one other plan is singular", () => {
  assert.equal(otherPlansLabel(1), "1 autre plan");
});

test("several other plans are plural", () => {
  assert.equal(otherPlansLabel(2), "2 autres plans");
});

// The daily readings card (spec: docs/superpowers/specs/2026-12-03-daily-readings-design.md).

test("today's readings", () => {
  assert.deepEqual(readingsCardCopy("2026-12-03", { kind: "today" }), {
    leafWeekday: "JEU",
    leafDay: "3",
    eyebrow: "Lectures du jour",
    caption: "Jeudi 3 décembre",
    isToday: true,
  });
});

test("yesterday's readings before the change-over", () => {
  const copy = readingsCardCopy("2026-12-02", { kind: "yesterday", nextAt: new Date(2026, 11, 3, 9, 0) });
  assert.equal(copy?.leafWeekday, "MER");
  assert.equal(copy?.eyebrow, "Lectures de mercredi 2 décembre");
  assert.equal(copy?.caption, "Celles d’aujourd’hui arrivent vers 9 h");
  assert.equal(copy?.isToday, false);
});

test("yesterday after the change-over and tomorrow have no caption", () => {
  assert.equal(readingsCardCopy("2026-12-02", { kind: "yesterday", nextAt: null })?.caption, null);
  const tomorrow = readingsCardCopy("2026-12-04", { kind: "tomorrow" });
  assert.equal(tomorrow?.eyebrow, "Lectures de vendredi 4 décembre");
  assert.equal(tomorrow?.caption, null);
  assert.equal(tomorrow?.isToday, false);
});

test("the first of the month reads « 1er »", () => {
  assert.equal(readingsCardCopy("2026-11-01", { kind: "today" })?.caption, "Dimanche 1er novembre");
  assert.equal(readingsCardCopy("2026-11-01", { kind: "today" })?.leafDay, "1");
});

test("stale readings have no card", () => {
  assert.equal(readingsCardCopy("2026-11-20", { kind: "stale" }), null);
});

test("an hour on the dot and with minutes", () => {
  assert.equal(formatHour(new Date(2026, 11, 3, 9, 0)), "9 h");
  assert.equal(formatHour(new Date(2026, 11, 3, 13, 30)), "13 h 30");
  assert.equal(formatHour(new Date(2026, 11, 3, 17, 5)), "17 h 05");
});

const reading = (reference: string, complete = true): Reading => ({ reference, complete, passages: [] });
const readings = (rs: Reading[], gospel: Reading | null): DailyReadings => ({ date: "2026-12-03", readings: rs, gospel });

test("rows: first reading, second reading, Gospel; incomplete ones can't open", () => {
  const rows = readingRows(readings([reading("Isaïe 26, 1-6"), reading("Sagesse 3, 1-9", false)], reading("Matthieu 7, 21")));
  assert.deepEqual(rows, [
    { part: "reading-1", label: "1re lecture", reference: "Isaïe 26, 1-6", openable: true },
    { part: "reading-2", label: "2e lecture", reference: "Sagesse 3, 1-9", openable: false },
    { part: "gospel", label: "Évangile", reference: "Matthieu 7, 21", openable: true },
  ]);
});

test("a third reading is left off the card", () => {
  const rows = readingRows(readings([reading("A"), reading("B"), reading("C")], null));
  assert.deepEqual(rows.map((r) => r.part), ["reading-1", "reading-2"]);
});

// The readings page.

test("every reading then the Gospel, with French labels", () => {
  const parts = readingParts(readings([reading("A"), reading("B"), reading("C")], reading("G")));
  assert.deepEqual(parts.map((p) => p.part), ["reading-1", "reading-2", "reading-3", "gospel"]);
  assert.deepEqual(parts.map((p) => p.label), ["1re lecture", "2e lecture", "3e lecture", "Évangile"]);
  assert.equal(parts[3].reading.reference, "G");
});

test("no Gospel means no Gospel part", () => {
  assert.deepEqual(readingParts(readings([reading("A")], null)).map((p) => p.part), ["reading-1"]);
});

test("an unknown or missing part opens at the top", () => {
  const parts = [{ part: "reading-1" }, { part: "gospel" }];
  assert.equal(partIndex(parts, "gospel"), 1);
  assert.equal(partIndex(parts, "reading-2"), 0);
  assert.equal(partIndex(parts, undefined), 0);
});

test("long date", () => {
  assert.equal(longDate("2026-12-03"), "Jeudi 3 décembre");
});
