/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { fullMask, isChapterFinished, parseChapterRef } from "./utils.ts";

test("fullMask marks verses with text and skips empty ones", () => {
  assert.equal(fullMask(["a", "", "b"]), "101");
});

test("a full mask finishes the chapter", () => {
  const verses = ["a", "", "b"];
  assert.equal(isChapterFinished(fullMask(verses), verses), true);
});

test("parseChapterRef reads a bundled book's chapter", () => {
  assert.deepEqual(parseChapterRef("JHN.3"), { book: "JHN", chapter: 3 });
});

test("parseChapterRef rejects unknown books and malformed refs", () => {
  assert.equal(parseChapterRef("XYZ.1"), null);
  assert.equal(parseChapterRef("JHN"), null);
  assert.equal(parseChapterRef("JHN.0"), null);
});
