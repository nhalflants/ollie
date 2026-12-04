/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { bibleChapters, createBibleRepository } from "./repository.ts";
import { fixture } from "./test-fixtures.ts";

test("queries throw before registration", () => {
  assert.throws(() => bibleChapters("jnd"), /Bible database not registered/);
});

test("bibleChapters lists chapters in book order", () => {
  assert.deepEqual(createBibleRepository(fixture()).bibleChapters("jnd"), ["GEN.1", "DAN.3"]);
});

test("getChapter orders verses and builds keys and labels", () => {
  const repo = createBibleRepository(fixture());
  const esther = repo.getChapter("aelf", "EST.4");
  assert.equal(esther?.bookName, "Esther");
  assert.deepEqual(esther?.verses.map((v) => v.id), ["17", "17a", "17b"]);
  assert.deepEqual(esther?.verses[1], { key: "EST.4.17a", id: "17a", label: "17a", text: "a" });
  assert.deepEqual(repo.getChapter("jnd", "DAN.3")?.verses[1], { key: "DAN.3.91", id: "91", label: "24", text: "Alors le roi" });
});

test("getChapter returns null for a chapter the version lacks", () => {
  assert.equal(createBibleRepository(fixture()).getChapter("jnd", "EST.4"), null);
});

test("getChapter returns the same object for the same chapter", () => {
  const repo = createBibleRepository(fixture());
  assert.equal(repo.getChapter("aelf", "GEN.1"), repo.getChapter("aelf", "GEN.1"));
});

test("bookName comes from the version's books", () => {
  const repo = createBibleRepository(fixture());
  assert.equal(repo.bookName("aelf", "EST"), "Esther");
  assert.equal(repo.bookName("jnd", "EST"), null);
});

test("bookList lists books in order with their chapters", () => {
  const books = createBibleRepository(fixture()).bookList("aelf");
  assert.deepEqual(
    books.map((b) => [b.code, b.name, b.testament, b.chapters]),
    [
      ["GEN", "Genèse", "old", [{ chapter: 1, verseCount: 1 }]],
      ["EST", "Esther", "old", [{ chapter: 0, verseCount: 1 }, { chapter: 4, verseCount: 3 }]],
      ["DAN", "Daniel", "old", [{ chapter: 3, verseCount: 1 }]],
    ],
  );
});

test("bookList returns the same list for the same version", () => {
  const repo = createBibleRepository(fixture());
  assert.equal(repo.bookList("jnd"), repo.bookList("jnd"));
});

test("verseIds returns ids in reading order", () => {
  const repo = createBibleRepository(fixture());
  assert.deepEqual(repo.verseIds("aelf", "EST.4"), ["17", "17a", "17b"]);
  assert.deepEqual(repo.verseIds("jnd", "EST.4"), []);
});

test("verseIds returns the same array for the same chapter", () => {
  const repo = createBibleRepository(fixture());
  assert.equal(repo.verseIds("aelf", "EST.4"), repo.verseIds("aelf", "EST.4"));
});
