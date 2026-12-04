// Books domain: the reader's progress through the Bible (features F3 "Reading progress rules", F7, F15 offline-first):
// which verses are read, private likes, the resume point and the version being read, saved on the device.
// Every address is a shared verse key or chapter ref, so likes, progress and the resume point survive a version switch
// (spec 2026-12-02-bible-database-design). Callers speak in chapters; this module looks up each version's verses.
// Pure: storage and the Bible text are passed in, so `npm test` runs it on node:sqlite (store.ts makes the app's one).
// The resume point has its own key: it moves on every settled verse, and saving it must not rewrite every verse read.

import { chapterRef, isBookCode, parseVerseKey, verseKey } from "./keys.ts";
import { DEFAULT_VERSION, VERSION_IDS, type BookCode, type BookSummary, type ChapterRef, type VersionId } from "./types.ts";

/** Read verses, likes and the version: everything but the resume point. */
export const STORAGE_KEY = "oliva.books.v1";
/** The resume point alone, as the plain verse key "GEN.1.3". */
export const RESUME_STORAGE_KEY = "oliva.books.resume.v1";

export type BookState = {
  /** Verse ids read per chapter, keyed "EST.4": ["1", "2", "17a"]. Not a bitset: lettered verses don't fit one. */
  read: Record<string, string[]>;
  /**
   * Private likes (no counts in MVP): verse key "GEN.1.3" → when it was liked, an ISO time. Shared across versions.
   * The time orders the J'aime list (F9), newest first.
   */
  likes: Record<string, string>;
  /** Last settled verse key, "GEN.1.3". */
  resume: string | null;
  /** The Bible version being read. */
  version: VersionId;
};

/** Where the state is saved: the part of localStorage this module uses. */
export type ProgressStorage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** The Bible text this module reads: each version's verse ids and books (repository.ts). */
export type ProgressRepository = {
  verseIds(version: VersionId, ref: ChapterRef): string[];
  bookList(version: VersionId): BookSummary[];
};

/** The whole Bible, in the version being read (book picker). */
export type ReadingProgress = {
  finishedBooks: ReadonlySet<BookCode>;
  finishedChapterCount: number;
  /** The book of the resume verse. */
  currentBook: BookCode | null;
};

/** One book, in the version being read (chapter page). */
export type BookProgress = {
  book: BookSummary;
  finishedChapters: ReadonlySet<number>;
  /** The chapter of the resume verse, when it is in this book. */
  currentChapter: number | null;
};

const DEFAULT_STATE: BookState = { read: {}, likes: {}, resume: null, version: DEFAULT_VERSION };

/** Saved data merged over the defaults, so a new field needs no new storage key. */
function load(storage: ProgressStorage): BookState {
  const resume = storage.getItem(RESUME_STORAGE_KEY) || null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, resume };
    const merged = { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<BookState>), resume };
    if (!(VERSION_IDS as readonly string[]).includes(merged.version)) merged.version = DEFAULT_VERSION;
    return merged;
  } catch {
    return { ...DEFAULT_STATE, resume };
  }
}

/** Saves the keys whose part of the state changed. The two are independent: neither has to be saved with the other. */
function save(storage: ProgressStorage, before: BookState, next: BookState) {
  if (next.resume !== before.resume) storage.setItem(RESUME_STORAGE_KEY, next.resume ?? "");
  if (next.read !== before.read || next.likes !== before.likes || next.version !== before.version) {
    const { resume: _resume, ...saved } = next;
    storage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }
}

export function createReadingProgress({ storage, repository }: { storage: ProgressStorage; repository: ProgressRepository }) {
  let state = load(storage);
  const listeners = new Set<() => void>();
  /** Chapters opened from the book picker this session (not saved): Lire remounts its feed when it changes. */
  let jumps = 0;

  function update(next: BookState) {
    save(storage, state, next);
    state = next;
    listeners.forEach((listener) => listener());
  }

  /**
   * A chapter is finished in a version when every verse that version has is read (product decision 2026-11-30):
   * verses read in another version only don't count against it. A read list shorter than the chapter's verse count
   * can't be complete, so the verse query only runs for chapters that pass that test.
   */
  function isFinished(ref: ChapterRef, verseCount: number): boolean {
    const read = state.read[ref];
    if (!read || read.length < verseCount) return false;
    const done = new Set(read);
    return repository.verseIds(state.version, ref).every((id) => done.has(id));
  }

  function finishedChapters(book: BookSummary): Set<number> {
    return new Set(book.chapters.filter((c) => isFinished(chapterRef(book.code, c.chapter), c.verseCount)).map((c) => c.chapter));
  }

  // The reads below are computed once per state: React subscribes with useSyncExternalStore, which needs the same
  // object back until something changes. Every write replaces `state`, so the state object is the cache key.
  let summary: { for: BookState; value: ReadingProgress } | null = null;
  const books = new Map<string, { for: BookState; value: BookProgress | null }>();

  return {
    get: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** How many chapters were opened from the book picker this session. */
    jumps: () => jumps,

    /** Finished books and the current book, in the version being read. */
    readingProgress(): ReadingProgress {
      if (summary?.for !== state) {
        const finishedBooks = new Set<BookCode>();
        let finishedChapterCount = 0;
        for (const book of repository.bookList(state.version)) {
          const completed = finishedChapters(book).size;
          finishedChapterCount += completed;
          if (completed === book.chapters.length) finishedBooks.add(book.code);
        }
        const currentBook = state.resume ? (parseVerseKey(state.resume)?.book ?? null) : null;
        summary = { for: state, value: { finishedBooks, finishedChapterCount, currentBook } };
      }
      return summary.value;
    },

    /** One book's finished chapters and current chapter, or null when `code` isn't a book of the version being read. */
    bookProgress(code: string): BookProgress | null {
      const cached = books.get(code);
      if (cached?.for === state) return cached.value;
      const book = isBookCode(code) ? repository.bookList(state.version).find((b) => b.code === code) : undefined;
      let value: BookProgress | null = null;
      if (book) {
        const at = state.resume ? parseVerseKey(state.resume) : null;
        value = { book, finishedChapters: finishedChapters(book), currentChapter: at?.book === code ? at.chapter : null };
      }
      books.set(code, { for: state, value });
      return value;
    },

    /** A verse stayed settled long enough to count as read. */
    markVerseRead(ref: ChapterRef, id: string) {
      const before = state.read[ref];
      if (before?.includes(id)) return;
      update({ ...state, read: { ...state.read, [ref]: [...(before ?? []), id] } });
    },

    /** Merge a completed passage in one write, preserving read verses outside the selection. */
    markVersesRead(ref: ChapterRef, ids: string[]) {
      const before = state.read[ref] ?? [];
      const merged = [...new Set([...before, ...ids])];
      if (merged.length === before.length) return;
      update({ ...state, read: { ...state.read, [ref]: merged } });
    },

    /** Marks every verse of the chapter in the version being read (chapter page, a completed plan day). */
    markChapterRead(ref: ChapterRef) {
      const ids = repository.verseIds(state.version, ref);
      const before = state.read[ref] ?? [];
      const missing = ids.filter((id) => !before.includes(id));
      if (missing.length === 0) return;
      update({ ...state, read: { ...state.read, [ref]: [...before, ...missing] } });
    },

    /** Clears the chapter's read verses (chapter page, F7), in every version. Likes and the resume point stay. */
    markChapterUnread(ref: ChapterRef) {
      if (!(ref in state.read)) return;
      const { [ref]: _cleared, ...read } = state.read;
      update({ ...state, read });
    },

    /** Opens Lire on a chapter picked in the book picker: the resume point moves to its first verse in this version. */
    goToChapter(ref: ChapterRef) {
      const first = repository.verseIds(state.version, ref)[0];
      if (first === undefined) return;
      jumps += 1;
      update({ ...state, resume: verseKey(ref, first) });
    },

    /** Returns the new like state. */
    toggleLike(key: string, at = new Date()): boolean {
      const likes = { ...state.likes };
      const on = !(key in likes);
      if (on) likes[key] = at.toISOString();
      else delete likes[key];
      update({ ...state, likes });
      return on;
    },

    setResume(key: string) {
      if (state.resume !== key) update({ ...state, resume: key });
    },

    setVersion(version: VersionId) {
      if (state.version !== version) update({ ...state, version });
    },
  };
}

export type ReadingProgressStore = ReturnType<typeof createReadingProgress>;
