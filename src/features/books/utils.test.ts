/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import type { BookCode, BookSummary, Testament } from "@/domains/books";

import {
  bookSections,
  chapterCountLabel,
  chapterProgressLabel,
  chapterTileLabel,
  currentChapterIn,
  markActionLabel,
  noMatchMessage,
  normalizeBookQuery,
} from "./utils.ts";

const book = (code: BookCode, name: string, testament: Testament): BookSummary => ({
  code,
  name,
  testament,
  chapters: [{ chapter: 1, verseCount: 1 }],
});

const books = [
  book("GEN", "Genèse", "old"),
  book("SNG", "Cantique des cantiques", "old"),
  book("JHN", "Jean", "new"),
  book("1CO", "1 Corinthiens", "new"),
  book("2CO", "2 Corinthiens", "new"),
  book("1JN", "1 Jean", "new"),
];

const codes = (query: string) => bookSections(books, query).flatMap((s) => s.data.map((b) => b.code));

test("normalizeBookQuery drops case, accents and spaces", () => {
  assert.equal(normalizeBookQuery("  Genèse 1 "), "genese1");
});

test("bookSections with no query lists both testaments in order", () => {
  const sections = bookSections(books, "");
  assert.deepEqual(
    sections.map((s) => s.title),
    ["Ancien Testament", "Nouveau Testament"],
  );
  assert.deepEqual(codes(""), ["GEN", "SNG", "JHN", "1CO", "2CO", "1JN"]);
  assert.deepEqual(bookSections(books, "   "), sections);
});

test("search ignores case, accents and spaces", () => {
  assert.deepEqual(codes("  GENESE "), ["GEN"]);
  assert.deepEqual(codes("1co"), ["1CO"]);
  assert.deepEqual(codes("cantique des"), ["SNG"]);
  assert.deepEqual(codes("jean"), ["JHN", "1JN"]);
});

test("a search matching one testament drops the other section", () => {
  const sections = bookSections(books, "corinthiens");
  assert.deepEqual(
    sections.map((s) => s.title),
    ["Nouveau Testament"],
  );
});

test("no match gives no sections", () => {
  assert.deepEqual(bookSections(books, "xyz"), []);
  assert.equal(noMatchMessage(" xyz "), "Aucun livre ne correspond à « xyz ».");
});

test("chapterCountLabel", () => {
  assert.equal(chapterCountLabel(1), "1 chapitre");
  assert.equal(chapterCountLabel(50), "50 chapitres");
});

test("chapterProgressLabel counts chapters read", () => {
  assert.equal(chapterProgressLabel(12, 50), "12 / 50 chapitres lus");
  assert.equal(chapterProgressLabel(50, 50), "50 / 50 chapitres lus");
});

test("chapterTileLabel adds read and current", () => {
  assert.equal(chapterTileLabel(3, true, true), "Chapitre 3, lu, en cours de lecture");
  assert.equal(chapterTileLabel(0, false, false), "Chapitre 0");
});

test("markActionLabel offers the opposite of the chapter's state", () => {
  assert.equal(markActionLabel(false), "Marquer comme lu");
  assert.equal(markActionLabel(true), "Marquer comme non lu");
});

test("currentChapterIn reads the resume chapter of this book only", () => {
  assert.equal(currentChapterIn("GEN", "GEN.5.3"), 5);
  assert.equal(currentChapterIn("GEN", "EXO.1.1"), null);
  assert.equal(currentChapterIn("GEN", null), null);
  assert.equal(currentChapterIn("EST", "EST.0.1a"), 0);
});
