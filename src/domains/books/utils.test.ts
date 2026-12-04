/// <reference types="node" />

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BOOK_CODES, type BookCode, type BookSummary, type ChapterRef, type Verse } from "./types.ts";
import {
  finishedChapters,
  formatReference,
  isBookFinished,
  isChapterFinished,
  parseChapterRef,
  parseVerseKey,
  resumeChapter,
  verseIndex,
  verseKey,
  withVerseRead,
  withoutChapter,
} from "./utils.ts";

const verses = (...ids: string[]): Verse[] =>
  ids.map((id) => ({ key: verseKey("PSA.3", id), id, label: id, text: "texte" }));

test("parseVerseKey reads plain and lettered keys", () => {
  assert.deepEqual(parseVerseKey("EST.4.17a"), { book: "EST", chapter: 4, id: "17a" });
  assert.deepEqual(parseVerseKey("GEN.1.1"), { book: "GEN", chapter: 1, id: "1" });
});

test("parseVerseKey rejects malformed keys and unknown books", () => {
  for (const key of ["GEN.1", "XYZ.1.1", "GEN.1.17ab", "GEN.1.a"]) assert.equal(parseVerseKey(key), null, key);
});

test("parseChapterRef accepts chapter 0", () => {
  assert.deepEqual(parseChapterRef("EST.0"), { book: "EST", chapter: 0 });
});

test("parseChapterRef rejects unknown books and malformed refs", () => {
  for (const ref of ["XYZ.1", "JHN", "JHN.-1", "JHN.1.2"]) assert.equal(parseChapterRef(ref), null, ref);
});

test("verseKey and formatReference use the verse id and label", () => {
  assert.equal(verseKey("EST.4", "17a"), "EST.4.17a");
  assert.equal(formatReference("Esther", 4, "17a"), "ESTHER 4:17a");
});

test("a chapter is finished when every verse of this version is read", () => {
  assert.equal(isChapterFinished(["1", "17a"], ["1", "17a"]), true);
  assert.equal(isChapterFinished(["1"], ["1", "17a"]), false);
  assert.equal(isChapterFinished(undefined, ["1"]), false);
  // Psalm heading read in JND, missing in AELF.
  assert.equal(isChapterFinished(["1", "2", "3"], ["2", "3"]), true);
});

test("withVerseRead adds a verse once", () => {
  const read = ["1"];
  assert.equal(withVerseRead(read, "1"), read);
  assert.deepEqual(withVerseRead(undefined, "17a"), ["17a"]);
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

test("BOOK_CODES lists every book of data/testaments.json in order", () => {
  assert.deepEqual([...BOOK_CODES], Object.keys(JSON.parse(readFileSync("data/testaments.json", "utf8"))));
});

const book = (code: BookCode, chapters: [number, number][]): BookSummary => ({
  code,
  name: code,
  testament: "old",
  chapters: chapters.map(([chapter, verseCount]) => ({ chapter, verseCount })),
});

/** A verseIdsOf stub over fixed ids, recording the chapters it was asked for. */
function idsOf(ids: Record<string, string[]>) {
  const calls: ChapterRef[] = [];
  const fn = (ref: ChapterRef) => {
    calls.push(ref);
    return ids[ref] ?? [];
  };
  return { fn, calls };
}

const esther = book("EST", [[0, 1], [4, 3]]);
const estherIds = { "EST.0": ["1"], "EST.4": ["17", "17a", "17b"] };

test("isBookFinished is true when every chapter is read", () => {
  assert.equal(isBookFinished(esther, { "EST.0": ["1"], "EST.4": ["17", "17a", "17b"] }, idsOf(estherIds).fn), true);
});

test("isBookFinished is false when a chapter is missing or partly read", () => {
  assert.equal(isBookFinished(esther, { "EST.4": ["17", "17a", "17b"] }, idsOf(estherIds).fn), false);
  assert.equal(isBookFinished(esther, { "EST.0": ["1"], "EST.4": ["17"] }, idsOf(estherIds).fn), false);
});

test("isBookFinished skips chapters whose read list is too short", () => {
  const stub = idsOf(estherIds);
  assert.equal(isBookFinished(esther, { "EST.4": ["17", "17a", "17b"] }, stub.fn), false);
  assert.deepEqual(stub.calls, []);
  isBookFinished(esther, { "EST.0": ["1"], "EST.4": ["17", "17a"] }, stub.fn);
  assert.deepEqual(stub.calls, ["EST.0"]);
});

test("isBookFinished counts only this version's verses", () => {
  const jnd = book("EST", [[4, 3]]);
  const ids = idsOf({ "EST.4": ["17", "17b", "18"] }).fn;
  assert.equal(isBookFinished(jnd, { "EST.4": ["17", "17a", "17b"] }, ids), false);
  assert.equal(isBookFinished(jnd, { "EST.4": ["17", "17a", "17b", "18"] }, ids), true);
});

test("finishedChapters lists the finished chapters, chapter 0 included", () => {
  assert.deepEqual(finishedChapters(esther, { "EST.0": ["1"], "EST.4": ["17"] }, idsOf(estherIds).fn), new Set([0]));
});

test("finishedChapters counts only this version's verses", () => {
  const stub = idsOf({ "EST.4": ["17", "17b", "18"] });
  assert.deepEqual(finishedChapters(book("EST", [[4, 3]]), { "EST.4": ["17", "17a", "17b"] }, stub.fn), new Set());
  assert.equal(stub.calls.length, 1);
});

test("withoutChapter removes one chapter and keeps the rest", () => {
  const read = { "EST.4": ["1"], "GEN.1": ["1"] };
  assert.deepEqual(withoutChapter(read, "EST.4"), { "GEN.1": ["1"] });
  assert.equal(withoutChapter(read, "EXO.1"), read);
});
