import assert from "node:assert/strict";
import { test } from "node:test";

import { bibleDbName, versificationDiff, versionRows } from "./rows.mjs";
import { KEY_REMAPS } from "./sources.mjs";

const testaments = { GEN: "old", DAN: "old", EST: "old", TOB: "old", PSA: "old", LJE: "old" };
const meta = { title: "Test", rights: { copyright: "Public Domain" } };
const row = (code, chapter, verse, extra = {}) => ({ code, book: `Livre ${code}`, chapter, verse, text: "texte", ...extra });
const source = (...verses) => ({ meta, verses });

test("a lettered label becomes a suffix", () => {
  const { verses } = versionRows("aelf", source(row("EST", 4, 17, { label: "17a" })), testaments);
  assert.deepEqual(verses[0], { book: "EST", chapter: 4, verse: 17, suffix: "a", label: null, text: "texte" });
});

test("a range keeps its label on the first verse", () => {
  const { verses } = versionRows("aelf", source(row("TOB", 9, 3, { label: "3-4" })), testaments);
  assert.deepEqual(verses[0], { book: "TOB", chapter: 9, verse: 3, suffix: "", label: "3-4", text: "texte" });
});

test("JND Daniel 3:24–33 are keyed 91–100", () => {
  const { verses } = versionRows("jnd", source(row("DAN", 3, 23), row("DAN", 3, 24), row("DAN", 3, 33)), testaments, KEY_REMAPS.jnd);
  assert.deepEqual(
    verses.map(({ verse, label }) => ({ verse, label })),
    [
      { verse: 23, label: null },
      { verse: 91, label: "24" },
      { verse: 100, label: "33" },
    ],
  );
});

test("chapter 0 and verse 0 are kept", () => {
  const { chapters, verses } = versionRows("aelf", source(row("EST", 0, 1), row("LJE", 1, 0)), testaments);
  assert.deepEqual(
    chapters.map(({ book, chapter }) => ({ book, chapter })),
    [
      { book: "EST", chapter: 0 },
      { book: "LJE", chapter: 1 },
    ],
  );
  assert.equal(verses[1].verse, 0);
});

test("text is trimmed and keeps line breaks", () => {
  const { verses } = versionRows("aelf", source(row("GEN", 1, 1, { text: " a\nb " })), testaments);
  assert.equal(verses[0].text, "a\nb");
});

test("books keep source order and count their verses", () => {
  const { books, chapters, version } = versionRows("jnd", source(row("GEN", 1, 1), row("GEN", 1, 2), row("TOB", 1, 1)), testaments);
  assert.deepEqual(version, { id: "jnd", title: "Test", copyright: "Public Domain" });
  assert.deepEqual(books, [
    { code: "GEN", position: 1, name: "Livre GEN", testament: "old" },
    { code: "TOB", position: 2, name: "Livre TOB", testament: "old" },
  ]);
  assert.deepEqual(chapters[0], { book: "GEN", chapter: 1, verse_count: 2 });
});

test("bad input throws", () => {
  assert.throws(() => versionRows("jnd", source(row("XYZ", 1, 1)), testaments), /Unknown book XYZ/);
  assert.throws(() => versionRows("jnd", source(row("GEN", 1, 1, { text: "  " })), testaments), /GEN\.1\.1/);
  assert.throws(() => versionRows("jnd", source(row("GEN", 1, 1, { label: "x" })), testaments), /GEN\.1\.1/);
  assert.throws(() => versionRows("jnd", source(row("GEN", 1, 1), row("GEN", 1, 1)), testaments), /GEN\.1\.1/);
});

test("versificationDiff lists keys and whole books", () => {
  const a = versionRows("a", source(row("PSA", 3, 1), row("PSA", 3, 2)), testaments);
  const b = versionRows("b", source(row("PSA", 3, 2), row("TOB", 1, 1)), testaments);
  assert.deepEqual(versificationDiff([a, b]), { "a→b": ["PSA.3.1"], "b→a": ["TOB"] });
});

test("bibleDbName changes with any text", () => {
  const rows = () => [versionRows("jnd", source(row("GEN", 1, 1)), testaments)];
  const name = bibleDbName(rows());
  assert.match(name, /^bible-[0-9a-f]{12}\.db$/);
  assert.equal(bibleDbName(rows()), name);
  const changed = [versionRows("jnd", source(row("GEN", 1, 1, { text: "autre" })), testaments)];
  assert.notEqual(bibleDbName(changed), name);
});

test("bibleDbName changes with the schema", () => {
  const rows = [versionRows("jnd", source(row("GEN", 1, 1)), testaments)];
  assert.notEqual(bibleDbName(rows, "CREATE TABLE a (x);"), bibleDbName(rows, "CREATE TABLE a (x, y);"));
});
