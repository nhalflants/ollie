/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Chapter, ChapterRef } from "@/domains/books";
import { passageChapter, selectPassage, verseKey, type ReadingPassage } from "@/domains/books/keys";
import { chapterMotion } from "@/theme/motion";

import { openCursor, releaseIntent, transitionTimeline, turnCursor, type FeedSource } from "./utils.ts";

/** A chapter of John with these verse ids. */
function chapter(n: number, ...ids: string[]): Chapter {
  const ref = `JHN.${n}` as ChapterRef;
  return {
    ref,
    book: "JHN",
    bookName: "Jean",
    chapter: n,
    verses: ids.map((id) => ({ key: verseKey(ref, id), id, label: id, text: `v${id}` })),
  };
}

/** John 1 (3 verses), 2 (2 verses), 3 (17, 17a, 18). */
const chapters = [chapter(1, "1", "2", "3"), chapter(2, "1", "2"), chapter(3, "17", "17a", "18")];
const source = (hasEnd = false): FeedSource => ({ count: chapters.length, hasEnd, chapterAt: (i) => chapters[i] });
const keys = (cursor: { feed: { items: { key: string }[] } }) => cursor.feed.items.map((item) => item.key);

test("range sessions page and scrub only selected verses, cross books, and end at the final bound", () => {
  const passages: ReadingPassage[] = [
    { chapter: "JHN.3", from: "17", to: "17a" },
    { chapter: "JHN.3", from: "18", to: "18" },
    { chapter: "PSA.23", from: "2", to: "3" },
  ];
  const psalm: Chapter = { ...chapter(1, "1", "2", "3", "4"), ref: "PSA.23", book: "PSA", chapter: 23 };
  psalm.verses = psalm.verses.map((verse) => ({ ...verse, key: verseKey("PSA.23", verse.id) }));
  const selection: FeedSource = {
    count: passages.length, hasEnd: true,
    chapterAt: (i) => selectPassage(passageChapter(passages[i]) === "PSA.23" ? psalm : chapters[2], passages[i]),
  };
  const first = openCursor(selection, { chapter: 0, verse: null });
  assert.deepEqual(keys(first), ["JHN.3.17", "JHN.3.17a"]);
  assert.deepEqual(first.feed.items.map((v) => v.type === "verse" ? v.position : null), [1, 2]);
  const second = turnCursor(selection, first, "forward")!;
  assert.deepEqual(keys(second), ["JHN.3.18"]);
  const last = turnCursor(selection, second, "forward")!;
  assert.deepEqual(keys(last), ["PSA.23.2", "PSA.23.3", "PSA.23.end"]);
  assert.equal(turnCursor(selection, last, "forward"), null);
  assert.deepEqual(keys(turnCursor(selection, last, "back")!), ["JHN.3.18"]);
  assert.equal(turnCursor(selection, first, "back"), null);
});

test("the feed opens on the start verse, settled there", () => {
  const cursor = openCursor(source(), { chapter: 2, verse: "17a" });
  assert.equal(cursor.chapter, 2);
  assert.deepEqual(keys(cursor), ["JHN.3.17", "JHN.3.17a", "JHN.3.18"]);
  assert.equal(cursor.opening, 1);
  assert.equal(cursor.settled, 1);
});

test("a start verse past the chapter's end opens on its last verse, a null verse on the first", () => {
  assert.equal(openCursor(source(), { chapter: 0, verse: "9" }).opening, 2);
  assert.equal(openCursor(source(), { chapter: 0, verse: null }).opening, 0);
});

test("a start chapter outside the session is clamped into it", () => {
  assert.equal(openCursor(source(), { chapter: 9, verse: null }).chapter, 2);
  assert.equal(openCursor(source(), { chapter: -1, verse: null }).chapter, 0);
});

test("the end page follows the last verse of the last chapter only", () => {
  assert.deepEqual(keys(openCursor(source(true), { chapter: 1, verse: null })), ["JHN.2.1", "JHN.2.2"]);
  assert.deepEqual(keys(openCursor(source(true), { chapter: 2, verse: null })).at(-1), "JHN.3.end");
  assert.equal(keys(openCursor(source(false), { chapter: 2, verse: null })).length, 3);
});

test("turning forward opens on verse 1, turning back on the last verse", () => {
  const start = openCursor(source(), { chapter: 1, verse: "2" });
  const forward = turnCursor(source(), start, "forward");
  assert.equal(forward?.chapter, 2);
  assert.equal(forward?.opening, 0);
  const back = turnCursor(source(), start, "back");
  assert.equal(back?.chapter, 0);
  assert.equal(back?.opening, 2);
  assert.equal(back?.settled, 2);
});

test("in a session with an end page, turning back from it lands on the earlier chapter's last verse", () => {
  const back = turnCursor(source(true), openCursor(source(true), { chapter: 2, verse: null }), "back");
  assert.deepEqual(back && keys(back), ["JHN.2.1", "JHN.2.2"]);
  assert.equal(back?.opening, 1);
});

test("there is no chapter before the first or after the last", () => {
  assert.equal(turnCursor(source(), openCursor(source(), { chapter: 0, verse: null }), "back"), null);
  assert.equal(turnCursor(source(), openCursor(source(), { chapter: 2, verse: null }), "forward"), null);
});

const HEIGHT = 800;
const { pull } = chapterMotion;

test("a firm pull above the first slide goes back; a light one bounces", () => {
  const cursor = openCursor(source(), { chapter: 1, verse: null });
  assert.equal(releaseIntent(source(), cursor, { offsetY: -pull.back, pageHeight: HEIGHT, busy: false }), "back");
  assert.equal(releaseIntent(source(), cursor, { offsetY: -pull.back + 1, pageHeight: HEIGHT, busy: false }), null);
  // Not on the first slide: no back pull.
  assert.equal(releaseIntent(source(), { ...cursor, settled: 1 }, { offsetY: -200, pageHeight: HEIGHT, busy: false }), null);
});

test("a firm pull past the last verse goes forward", () => {
  const cursor = { ...openCursor(source(), { chapter: 1, verse: null }), settled: 1 };
  const atLast = HEIGHT * 1;
  assert.equal(releaseIntent(source(), cursor, { offsetY: atLast + pull.continue, pageHeight: HEIGHT, busy: false }), "forward");
  assert.equal(releaseIntent(source(), cursor, { offsetY: atLast + pull.continue - 1, pageHeight: HEIGHT, busy: false }), null);
});

test("no pull at the ends of the session, from the end page, or during a transition", () => {
  const first = openCursor(source(), { chapter: 0, verse: null });
  assert.equal(releaseIntent(source(), first, { offsetY: -500, pageHeight: HEIGHT, busy: false }), null);
  const last = { ...openCursor(source(), { chapter: 2, verse: null }), settled: 2 };
  assert.equal(releaseIntent(source(), last, { offsetY: 2 * HEIGHT + 500, pageHeight: HEIGHT, busy: false }), null);
  const end = { ...openCursor(source(true), { chapter: 2, verse: null }), settled: 3 };
  assert.equal(releaseIntent(source(true), end, { offsetY: 3 * HEIGHT + 500, pageHeight: HEIGHT, busy: false }), null);
  const middle = openCursor(source(), { chapter: 1, verse: null });
  assert.equal(releaseIntent(source(), middle, { offsetY: -500, pageHeight: HEIGHT, busy: true }), null);
});

test("Reduce Motion halves every phase except the hold", () => {
  const full = transitionTimeline("forward", false);
  const reduced = transitionTimeline("forward", true);
  assert.equal(reduced.out, full.out / 2);
  assert.equal(reduced.cardOut, full.cardOut / 2);
  assert.equal(reduced.hold, full.hold);
  assert.equal(full.swapAt, full.out + full.cardIn + full.hold);
  assert.equal(full.total, full.swapAt + full.cardOut + full.in);
});
