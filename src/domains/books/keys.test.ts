/// <reference types="node" />

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  BOOK_CODES,
  chapterRef,
  formatReference,
  isBookCode,
  parseChapterRef,
  parseVerseKey,
  resumeChapter,
  verseIndex,
  verseKey,
  verseNumber,
} from "./keys.ts";
import type { Verse } from "./types.ts";

test("parseVerseKey reads plain and lettered keys", () => {
  assert.deepEqual(parseVerseKey("EST.4.17a"), { book: "EST", chapter: 4, id: "17a" });
  assert.deepEqual(parseVerseKey("GEN.1.1"), { book: "GEN", chapter: 1, id: "1" });
  assert.deepEqual(parseVerseKey("EST.0.1a"), { book: "EST", chapter: 0, id: "1a" });
});

test("parseVerseKey rejects malformed keys and unknown books", () => {
  for (const key of ["GEN.1", "XYZ.1.1", "GEN.1.17ab", "GEN.1.a", "EST.4.x"]) assert.equal(parseVerseKey(key), null, key);
});

test("parseChapterRef accepts chapter 0", () => {
  assert.deepEqual(parseChapterRef("EST.0"), { book: "EST", chapter: 0 });
});

test("parseChapterRef rejects unknown books and malformed refs", () => {
  for (const ref of ["XYZ.1", "JHN", "JHN.-1", "JHN.1.2"]) assert.equal(parseChapterRef(ref), null, ref);
});

test("chapterRef and verseKey build the addresses parsing reads", () => {
  assert.equal(chapterRef("EST", 4), "EST.4");
  assert.equal(verseKey("EST.4", "17a"), "EST.4.17a");
  assert.deepEqual(parseVerseKey(verseKey(chapterRef("EST", 4), "17a")), { book: "EST", chapter: 4, id: "17a" });
});

test("verseNumber drops the verse id's letter", () => {
  assert.equal(verseNumber("17a"), 17);
  assert.equal(verseNumber("3"), 3);
});

test("isBookCode knows every version's books, deuterocanonical ones included", () => {
  assert.equal(isBookCode("TOB"), true);
  assert.equal(isBookCode("XYZ"), false);
  assert.equal(isBookCode("gen"), false);
});

test("BOOK_CODES lists every book of data/testaments.json in order", () => {
  assert.deepEqual([...BOOK_CODES], Object.keys(JSON.parse(readFileSync("data/testaments.json", "utf8"))));
});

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
