// Shared helpers for the verse-study agent's scripts (study-context.mjs, validate-study.mjs):
// verse keys, the J. N. Darby text and the commentary corpus index.
//
// Verse keys: BOOK.CHAPTER (whole chapter), BOOK.CHAPTER.VERSE, or BOOK.CHAPTER.VERSE-VERSE
// (a range inside one chapter). Book codes are the 3-letter codes of data/jnd.json.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CORPUS = join(ROOT, "data", "corpus");

const KEY = /^([1-3]?[A-Z]{2,3})\.(\d+)(?:\.(\d+)(?:-(\d+))?)?$/;

/** Parses a range key (one verse, a range, or a whole chapter). Returns { book, chapter, from, to } (from/to null for a whole chapter) or throws. */
export function parseKey(key) {
  const m = KEY.exec(String(key).trim());
  if (!m) throw new Error(`Not a range key: "${key}" (expected e.g. GEN.1.1, GEN.1.1-3 or GEN.1)`);
  const [, book, chapter, from, to] = m;
  const f = from === undefined ? null : Number(from);
  const t = to === undefined ? f : Number(to);
  if (f !== null && t < f) throw new Error(`Range runs backwards: "${key}"`);
  return { book, chapter: Number(chapter), from: f, to: t };
}

let jnd;
/** Loads data/jnd.json once. */
export function loadJnd() {
  jnd ??= JSON.parse(readFileSync(join(ROOT, "data", "jnd.json"), "utf8"));
  return jnd;
}

/** The verses a key covers, in order: [{ code, book, chapter, verse, text }]. Throws when any verse is missing. */
export function versesFor(key, bible = loadJnd()) {
  const { book, chapter, from, to } = parseKey(key);
  const inChapter = bible.verses.filter((v) => v.code === book && v.chapter === chapter);
  if (inChapter.length === 0) throw new Error(`No chapter ${book} ${chapter} in ${bible.meta?.id ?? "the Bible"}`);
  if (from === null) return inChapter;
  const out = inChapter.filter((v) => v.verse >= from && v.verse <= to);
  if (out.length !== to - from + 1) throw new Error(`Verse(s) missing for ${key}`);
  return out;
}

/** The exact text of a key: one verse, or the verses of a range joined by a space. */
export function textFor(key, bible = loadJnd()) {
  return versesFor(key, bible).map((v) => v.text).join(" ");
}

/** A French display reference: "Genèse 1:1", "Jean 1:1-3", "Genèse 1". */
export function displayRef(key, bible = loadJnd()) {
  const { chapter, from, to } = parseKey(key);
  const name = versesFor(key, bible)[0].book;
  if (from === null) return `${name} ${chapter}`;
  return from === to ? `${name} ${chapter}:${from}` : `${name} ${chapter}:${from}-${to}`;
}

/** data/corpus/sources.json as a map id → source. */
export function loadSources() {
  const list = JSON.parse(readFileSync(join(CORPUS, "sources.json"), "utf8"));
  return new Map(list.map((s) => [s.id, s]));
}

/** data/corpus/index/<BOOK>.json, or null when the book has no commentary yet. */
export function loadIndex(book) {
  const file = join(CORPUS, "index", `${book}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

/**
 * The commentary entries for one verse: the book introduction first, then every section whose range
 * covers the verse, as the index lists them. Each entry: { source, range, file, lines, chars, intro }.
 */
export function commentaryFor(key, index) {
  if (!index) return [];
  const { chapter, from, to } = parseKey(key);
  if (from === null || from !== to) throw new Error(`Commentary lookup takes one verse, got "${key}"`);
  const intro = (index.intro ?? []).map((e) => ({ ...e, range: `${index.book}.intro`, intro: true }));
  const verses = (index.verses[`${index.book}.${chapter}.${from}`] ?? []).map((e) => ({ ...e, intro: false }));
  return [...intro, ...verses];
}

/** The locator an agent cites for an index entry: "commentary/acbc/GEN/001.md:11-56". */
export function locatorOf(entry) {
  return `${entry.file}:${entry.lines[0]}-${entry.lines[1]}`;
}

/** Reads the lines of an index entry (1-based, inclusive) from data/corpus/. */
export function readEntry(entry) {
  const lines = readFileSync(join(CORPUS, entry.file), "utf8").split("\n");
  return lines.slice(entry.lines[0] - 1, entry.lines[1]).join("\n").trim();
}
