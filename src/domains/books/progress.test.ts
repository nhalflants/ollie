/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { createReadingProgress, STORAGE_KEY, type ProgressRepository, type ProgressStorage } from "./progress.ts";
import { createBibleRepository } from "./repository.ts";
import { fixture } from "./test-fixtures.ts";
import type { ChapterRef, VersionId } from "./types.ts";

// The fixture's verses: JND DAN 3 has 23 and 91 (shown as 24), AELF DAN 3 has 24; AELF has EST 0 (1a) and
// EST 4 (17, 17a, 17b), JND has no Esther.

function memoryStorage(saved?: string): ProgressStorage & { saved(): string | undefined } {
  const items = new Map<string, string>(saved === undefined ? [] : [[STORAGE_KEY, saved]]);
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    saved: () => items.get(STORAGE_KEY),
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
  progress.toggleLike("DAN.3.24");
  progress.setResume("DAN.3.24");
  progress.markChapterUnread("DAN.3");

  assert.deepEqual(progress.get().read, {});
  assert.deepEqual(progress.get().likes, { "DAN.3.24": true });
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

test("progress is saved and loaded again", () => {
  const storage = memoryStorage();
  const first = createReadingProgress({ storage, repository: countingRepository().repository });
  first.setVersion("aelf");
  first.markChapterRead("EST.0");
  first.toggleLike("EST.0.1a");

  const second = createReadingProgress({ storage, repository: countingRepository().repository });
  assert.deepEqual(second.get(), first.get());
});

test("an unknown saved version or unreadable data falls back to the defaults", () => {
  const unknown = createReadingProgress({
    storage: memoryStorage(JSON.stringify({ version: "kjv", likes: { "GEN.1.1": true } })),
    repository: countingRepository().repository,
  });
  assert.equal(unknown.get().version, "jnd");
  assert.deepEqual(unknown.get().likes, { "GEN.1.1": true });

  const broken = createReadingProgress({ storage: memoryStorage("{"), repository: countingRepository().repository });
  assert.deepEqual(broken.get(), { read: {}, likes: {}, resume: null, version: "jnd" });
});
