/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { verseKey } from "./keys.ts";
import type { Verse } from "./types.ts";
import { formatReference, resumeChapter, verseIndex } from "./utils.ts";

const verses = (...ids: string[]): Verse[] =>
  ids.map((id) => ({ key: verseKey("PSA.3", id), id, label: id, text: "texte" }));

test("formatReference upper-cases the book name and shows the label", () => {
  assert.equal(formatReference("Esther", 4, "17a"), "ESTHER 4:17a");
});

test("verseIndex falls forward to the next verse the version has", () => {
  // AELF Psalm 3 has no heading verse.
  const psalm = verses("2", "3");
  assert.equal(verseIndex(psalm, "1"), 0);
  assert.equal(verseIndex(psalm, "3"), 1);
  assert.equal(verseIndex(psalm, "9"), 1);
  assert.equal(verseIndex(psalm, null), 0);
  assert.equal(verseIndex(verses("17", "17a", "18"), "17a"), 1);
});

test("resumeChapter keeps the resume verse, else the same book, else the start", () => {
  assert.deepEqual(resumeChapter(["PSA.3", "PSA.4"], "PSA.3.1"), { chapter: 0, verse: "1" });
  assert.deepEqual(resumeChapter(["EST.1", "EST.2"], "EST.0.1a"), { chapter: 0, verse: null });
  assert.deepEqual(resumeChapter(["GEN.1"], "TOB.1.1"), { chapter: 0, verse: null });
  assert.deepEqual(resumeChapter(["GEN.1"], null), { chapter: 0, verse: null });
});
