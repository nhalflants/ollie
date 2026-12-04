import assert from "node:assert/strict";
import { test } from "node:test";

import { commentaryFor, displayRef, locatorOf, parseKey, textFor } from "./bible.mjs";

const bible = {
  meta: { id: "t" },
  verses: [
    { code: "GEN", book: "Genèse", chapter: 1, verse: 1, text: "A." },
    { code: "GEN", book: "Genèse", chapter: 1, verse: 2, text: "B." },
    { code: "JHN", book: "Jean", chapter: 1, verse: 1, text: "C." },
  ],
};

test("parseKey reads verses, ranges and chapters", () => {
  assert.deepEqual(parseKey("GEN.1.1"), { book: "GEN", chapter: 1, from: 1, to: 1 });
  assert.deepEqual(parseKey("1CO.13.4-7"), { book: "1CO", chapter: 13, from: 4, to: 7 });
  assert.deepEqual(parseKey("PSA.23"), { book: "PSA", chapter: 23, from: null, to: null });
  assert.throws(() => parseKey("Gen 1:1"), /Not a range key/);
  assert.throws(() => parseKey("GEN.1.5-2"), /backwards/);
});

test("textFor joins a range and rejects missing verses", () => {
  assert.equal(textFor("GEN.1.1-2", bible), "A. B.");
  assert.throws(() => textFor("GEN.1.1-3", bible), /missing/);
  assert.throws(() => textFor("EXO.1.1", bible), /No chapter/);
});

test("displayRef uses the French book name", () => {
  assert.equal(displayRef("JHN.1.1", bible), "Jean 1:1");
  assert.equal(displayRef("GEN.1.1-2", bible), "Genèse 1:1-2");
  assert.equal(displayRef("GEN.1", bible), "Genèse 1");
});

test("commentaryFor puts the book introduction first", () => {
  const index = {
    book: "GEN",
    intro: [{ source: "x", file: "commentary/x/GEN/001.md", lines: [5, 9], chars: 10 }],
    verses: { "GEN.1.1": [{ source: "y", range: "GEN.1.1-2", file: "commentary/y/GEN/001.md", lines: [11, 20], chars: 30 }] },
  };
  const entries = commentaryFor("GEN.1.1", index);
  assert.deepEqual(entries.map((e) => [e.source, e.range, e.intro]), [["x", "GEN.intro", true], ["y", "GEN.1.1-2", false]]);
  assert.equal(locatorOf(entries[1]), "commentary/y/GEN/001.md:11-20");
  assert.deepEqual(commentaryFor("GEN.1.2", index).length, 1);
  assert.deepEqual(commentaryFor("GEN.1.1", null), []);
});
