/// <reference types="node" />

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BOOK_CODES, chapterRef, isBookCode, parseChapterRef, parseVerseKey, verseKey, verseNumber } from "./keys.ts";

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
