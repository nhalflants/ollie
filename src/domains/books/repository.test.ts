/// <reference types="node" />

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { bibleChapters, createBibleRepository, type BibleDb } from "./repository.ts";

/** A tiny bible.db: JND GEN 1 and DAN 3 (with the 3:91 remap), AELF GEN 1, EST 0 and 4, and DAN 3. */
function fixture(): BibleDb {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("scripts/bible-db/schema.sql", "utf8"));
  db.exec(`
    INSERT INTO versions VALUES ('jnd', 'Darby', 'Public Domain'), ('aelf', 'AELF', '© AELF');
    INSERT INTO books VALUES
      ('jnd', 'GEN', 1, 'Genèse', 'old'), ('jnd', 'DAN', 2, 'Daniel', 'old'),
      ('aelf', 'GEN', 1, 'Genèse', 'old'), ('aelf', 'EST', 2, 'Esther', 'old'), ('aelf', 'DAN', 3, 'Daniel', 'old');
    INSERT INTO chapters VALUES
      ('jnd', 'GEN', 1, 1), ('jnd', 'DAN', 3, 2),
      ('aelf', 'GEN', 1, 1), ('aelf', 'EST', 0, 1), ('aelf', 'EST', 4, 3), ('aelf', 'DAN', 3, 1);
    INSERT INTO verses VALUES
      ('jnd', 'GEN', 1, 1, '', NULL, 'Au commencement'),
      ('jnd', 'DAN', 3, 91, '', '24', 'Alors le roi'),
      ('jnd', 'DAN', 3, 23, '', NULL, 'Et ces trois hommes'),
      ('aelf', 'GEN', 1, 1, '', NULL, 'AU COMMENCEMENT'),
      ('aelf', 'EST', 0, 1, 'a', NULL, 'zéro'),
      ('aelf', 'EST', 4, 17, 'b', NULL, 'b'),
      ('aelf', 'EST', 4, 17, '', NULL, 'dix-sept'),
      ('aelf', 'EST', 4, 17, 'a', NULL, 'a'),
      ('aelf', 'DAN', 3, 24, '', NULL, 'Or ils marchaient');
  `);
  return { getAllSync: (sql, params) => db.prepare(sql).all(...params) as never };
}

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
