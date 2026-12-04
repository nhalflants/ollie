/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { passageContains, passageKey, selectPassage, verseKey } from "./keys.ts";
import type { Chapter, ReadingPassage } from "./types.ts";

const chapter: Chapter = {
  ref: "EST.4", book: "EST", bookName: "Esther", chapter: 4,
  verses: ["1", "9", "10", "17", "17a", "17b", "18"].map((id) => ({
    id, key: verseKey("EST.4", id), label: id, text: `Verse ${id}`,
  })),
};

test("passages select inclusive bounds in source order, preserving keys and lettered IDs", () => {
  const passage: ReadingPassage = { chapter: "EST.4", from: "17", to: "17b" };
  const selected = selectPassage(chapter, passage);
  assert.deepEqual(selected.verses.map((v) => v.id), ["17", "17a", "17b"]);
  assert.equal(selected.verses[0], chapter.verses[3]);
  assert.equal(selectPassage(chapter, "EST.4"), chapter);
  assert.equal(passageKey("EST.4"), "EST.4");
  assert.equal(passageKey(passage), "EST.4:17-17b");
  assert.deepEqual(selectPassage(chapter, { chapter: "EST.4", from: "17a", to: "17a" }).verses.map((v) => v.id), ["17a"]);
});

test("resume membership respects numeric and lettered bounds and chapter identity", () => {
  const passage: ReadingPassage = { chapter: "EST.4", from: "9", to: "17a" };
  for (const id of ["9", "10", "17", "17a"]) assert.equal(passageContains(passage, `EST.4.${id}`), true);
  for (const key of ["EST.4.1", "EST.4.17b", "EST.4.18", "EST.3.10", "invalid"]) {
    assert.equal(passageContains(passage, key), false);
  }
});

test("missing, reversed or mismatched bounds fail instead of returning an entire chapter", () => {
  for (const passage of [
    { chapter: "EST.4", from: "2", to: "17" },
    { chapter: "EST.4", from: "17b", to: "17" },
    { chapter: "EST.4", from: "17", to: "19" },
    { chapter: "EST.3", from: "17", to: "18" },
  ] satisfies ReadingPassage[]) assert.throws(() => selectPassage(chapter, passage));
});
