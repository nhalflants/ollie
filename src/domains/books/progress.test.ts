/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createReadingProgress,
  RESUME_STORAGE_KEY,
  STORAGE_KEY,
  type ProgressRepository,
  type ProgressStorage,
} from "./progress.ts";
import { createBibleRepository } from "./repository.ts";
import { fixture } from "./test-fixtures.ts";
import type { ChapterRef, VersionId } from "./types.ts";

test("completing selected verses merges once, preserves other reads, and leaves the chapter partial", () => {
  const storage = memoryStorage();
  const progress = progressIn("aelf", storage);
  progress.markVerseRead("EST.4", "17");
  storage.writes.clear();
  progress.markVersesRead("EST.4", ["17a", "17a"]);
  assert.deepEqual(progress.get().read["EST.4"], ["17", "17a"]);
  assert.equal(progress.bookProgress("EST")?.finishedChapters.has(4), false);
  assert.equal(storage.writes.get(STORAGE_KEY), 1);
  progress.markVersesRead("EST.4", ["17a"]);
  assert.equal(storage.writes.get(STORAGE_KEY), 1);
  progress.markVersesRead("EST.4", ["17b"]);
  assert.equal(progress.bookProgress("EST")?.finishedChapters.has(4), true);
});

// The fixture's verses: JND DAN 3 has 23 and 91 (shown as 24), AELF DAN 3 has 24; AELF has EST 0 (1a) and
// EST 4 (17, 17a, 17b), JND has no Esther.

/** Storage in memory, optionally holding saved progress, that counts the writes to each key. */
function memoryStorage(saved?: string): ProgressStorage & { writes: Map<string, number> } {
  const items = new Map<string, string>(saved === undefined ? [] : [[STORAGE_KEY, saved]]);
  const writes = new Map<string, number>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
      writes.set(key, (writes.get(key) ?? 0) + 1);
    },
    writes,
  };
}

/** A repository over the fixture that records which chapters' verse ids were asked for. */
function countingRepository() {
  const repo = createBibleRepository(fixture());
  const queries: ChapterRef[] = [];
  const repository: ProgressRepository = {
    bookList: (version) => repo.bookList(version),
    verseIds: (version, ref) => {
      queries.push(ref);
      return repo.verseIds(version, ref);
    },
  };
  return { repository, queries };
}

function progressIn(version: VersionId, storage = memoryStorage()) {
  const progress = createReadingProgress({ storage, repository: countingRepository().repository });
  progress.setVersion(version);
  return progress;
}

test("marking a chapter read finishes it in this version only", () => {
  const progress = progressIn("aelf");
  progress.markChapterRead("DAN.3");
  assert.deepEqual(progress.bookProgress("DAN")?.finishedChapters, new Set([3]));

  // JND has verses AELF lacks: the chapter isn't finished there until they are read too.
  progress.setVersion("jnd");
  assert.deepEqual(progress.bookProgress("DAN")?.finishedChapters, new Set());
  progress.markChapterRead("DAN.3");
  assert.deepEqual(progress.bookProgress("DAN")?.finishedChapters, new Set([3]));

  // Verses only JND has don't count against AELF.
  progress.setVersion("aelf");
  assert.deepEqual(progress.bookProgress("DAN")?.finishedChapters, new Set([3]));
});

test("marking a chapter unread clears it in every version and keeps likes and the resume point", () => {
  const progress = progressIn("aelf");
  progress.markChapterRead("DAN.3");
  progress.toggleLike("DAN.3.24", new Date("2026-12-04T08:00:00Z"));
  progress.setResume("DAN.3.24");
  progress.markChapterUnread("DAN.3");

  assert.deepEqual(progress.get().read, {});
  assert.deepEqual(progress.get().likes, { "DAN.3.24": "2026-12-04T08:00:00.000Z" });
  assert.equal(progress.get().resume, "DAN.3.24");
});

test("a book is finished once every chapter the version has is", () => {
  const progress = progressIn("aelf");
  progress.markChapterRead("EST.4");
  assert.equal(progress.readingProgress().finishedBooks.has("EST"), false);
  progress.markChapterRead("EST.0");
  assert.deepEqual(progress.readingProgress().finishedBooks, new Set(["EST"]));
});

test("verses read one by one finish a chapter like marking it read", () => {
  const progress = progressIn("aelf");
  for (const id of ["17", "17b", "17a"]) progress.markVerseRead("EST.4", id);
  assert.deepEqual(progress.bookProgress("EST")?.finishedChapters, new Set([4]));
});

test("goToChapter moves the resume point to the chapter's first verse in this version", () => {
  const progress = progressIn("aelf");
  progress.goToChapter("EST.0");
  assert.equal(progress.get().resume, "EST.0.1a");
  assert.equal(progress.jumps(), 1);
  assert.equal(progress.readingProgress().currentBook, "EST");
  assert.equal(progress.bookProgress("EST")?.currentChapter, 0);
  assert.equal(progress.bookProgress("DAN")?.currentChapter, null);
});

test("goToChapter does nothing for a chapter the version lacks", () => {
  const progress = progressIn("jnd");
  progress.goToChapter("EST.4");
  assert.equal(progress.get().resume, null);
  assert.equal(progress.jumps(), 0);
});

test("bookProgress is null for an unknown code or a book the version lacks", () => {
  assert.equal(progressIn("aelf").bookProgress("XYZ"), null);
  assert.equal(progressIn("jnd").bookProgress("EST"), null);
});

test("chapters read too little are never queried for their verses", () => {
  const { repository, queries } = countingRepository();
  const progress = createReadingProgress({ storage: memoryStorage(), repository });
  progress.setVersion("aelf");
  progress.markVerseRead("EST.4", "17");
  progress.markVerseRead("EST.0", "1a");
  queries.length = 0;

  progress.bookProgress("EST");
  assert.deepEqual(queries, ["EST.0"]);
});

test("reads return the same object until the state changes", () => {
  const progress = progressIn("aelf");
  assert.equal(progress.bookProgress("EST"), progress.bookProgress("EST"));
  assert.equal(progress.readingProgress(), progress.readingProgress());

  const before = progress.readingProgress();
  progress.markVerseRead("EST.0", "1a");
  assert.notEqual(progress.readingProgress(), before);
});

test("writes that change nothing don't save or notify", () => {
  const storage = memoryStorage();
  const progress = createReadingProgress({ storage, repository: countingRepository().repository });
  progress.setVersion("aelf");
  progress.markChapterRead("EST.0");
  let notified = 0;
  progress.subscribe(() => notified++);

  progress.markChapterRead("EST.0");
  progress.markVerseRead("EST.0", "1a");
  progress.markChapterUnread("GEN.1");
  assert.equal(notified, 0);
});

test("a like records when it was made, and unliking forgets it", () => {
  const progress = progressIn("aelf");
  assert.equal(progress.toggleLike("EST.4.17", new Date("2026-12-04T08:00:00Z")), true);
  assert.equal(progress.toggleLike("EST.4.17a", new Date("2026-12-04T09:00:00Z")), true);
  assert.deepEqual(progress.get().likes, {
    "EST.4.17": "2026-12-04T08:00:00.000Z",
    "EST.4.17a": "2026-12-04T09:00:00.000Z",
  });

  // Liking again after unliking takes the new time.
  assert.equal(progress.toggleLike("EST.4.17"), false);
  assert.deepEqual(Object.keys(progress.get().likes), ["EST.4.17a"]);
  progress.toggleLike("EST.4.17", new Date("2026-12-04T10:00:00Z"));
  assert.equal(progress.get().likes["EST.4.17"], "2026-12-04T10:00:00.000Z");
});

test("progress is saved and loaded again", () => {
  const storage = memoryStorage();
  const first = createReadingProgress({ storage, repository: countingRepository().repository });
  first.setVersion("aelf");
  first.markChapterRead("EST.0");
  first.toggleLike("EST.0.1a");
  first.setResume("EST.0.1a");

  const second = createReadingProgress({ storage, repository: countingRepository().repository });
  assert.deepEqual(second.get(), first.get());
});

test("moving the resume point saves only its own key, and reading saves only the progress key", () => {
  const storage = memoryStorage();
  const progress = createReadingProgress({ storage, repository: countingRepository().repository });
  progress.setVersion("aelf");
  storage.writes.clear();

  progress.setResume("EST.4.17");
  progress.goToChapter("EST.0");
  assert.deepEqual(Object.fromEntries(storage.writes), { [RESUME_STORAGE_KEY]: 2 });

  storage.writes.clear();
  progress.markVerseRead("EST.4", "17");
  progress.toggleLike("EST.4.17");
  assert.deepEqual(Object.fromEntries(storage.writes), { [STORAGE_KEY]: 2 });
});

test("the progress key doesn't hold the resume point", () => {
  const storage = memoryStorage(JSON.stringify({ resume: "GEN.1.1" }));
  const progress = createReadingProgress({ storage, repository: countingRepository().repository });
  assert.equal(progress.get().resume, null);

  progress.setResume("EST.4.17");
  progress.markVerseRead("EST.4", "17");
  assert.equal(storage.getItem(RESUME_STORAGE_KEY), "EST.4.17");
  assert.equal("resume" in JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}"), false);
});

test("an unknown saved version or unreadable data falls back to the defaults", () => {
  const unknown = createReadingProgress({
    storage: memoryStorage(JSON.stringify({ version: "kjv", likes: { "GEN.1.1": "2026-12-04T08:00:00.000Z" } })),
    repository: countingRepository().repository,
  });
  assert.equal(unknown.get().version, "jnd");
  assert.deepEqual(unknown.get().likes, { "GEN.1.1": "2026-12-04T08:00:00.000Z" });

  const broken = createReadingProgress({ storage: memoryStorage("{"), repository: countingRepository().repository });
  assert.deepEqual(broken.get(), { read: {}, likes: {}, resume: null, version: "jnd" });
});
