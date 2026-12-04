// Books domain store: on-device reading state (features F3 "Reading progress rules", F15 offline-first):
// which verses are read, private likes, the resume point and the Bible version being read.
// Every verse address is a shared verse key ("GEN.1.1", "EST.4.17a"), the same in every version, so likes,
// progress and the resume point survive a version switch (spec 2026-12-02-bible-database-design).
// Persisted with the expo-sqlite localStorage polyfill; components subscribe with `useBookStore`.
// Pure helpers on this state (countRead, isChapterFinished, withVerseRead) live in utils.ts.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

import { DEFAULT_VERSION, VERSION_IDS, type ChapterRef, type VersionId } from "./types";
import { isChapterFinished, withoutChapter, withVerseRead } from "./utils";

const STORAGE_KEY = "oliva.books.v1";

export type BookState = {
  /** Verse ids read per chapter, keyed "EST.4": ["1", "2", "17a"]. Not a bitset: lettered verses don't fit one. */
  read: Record<string, string[]>;
  /** Private likes (no counts in MVP), keyed by verse key "GEN.1.3". Shared across versions. */
  likes: Record<string, true>;
  /** Last settled verse key, "GEN.1.3". */
  resume: string | null;
  /** The Bible version being read. */
  version: VersionId;
};

const DEFAULT_STATE: BookState = {
  read: {},
  likes: {},
  resume: null,
  version: DEFAULT_VERSION,
};

function load(): BookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = JSON.parse(raw) as Partial<BookState>;
    const merged = { ...DEFAULT_STATE, ...saved };
    if (!(VERSION_IDS as readonly string[]).includes(merged.version)) merged.version = DEFAULT_VERSION;
    return merged;
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set<() => void>();
/** Chapters opened from the book picker this session (not persisted): Lire remounts its feed when it changes. */
let jumps = 0;

function update(next: BookState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Counts chapters opened from the book picker; Lire keys its feed on it to reopen at the resume point. */
export function useChapterJumps(): number {
  return useSyncExternalStore(subscribe, () => jumps);
}

/** Subscribe to a slice of the books state. The selector must return a primitive or a stable reference. */
export function useBookStore<T>(selector: (s: BookState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export const bookStore = {
  get: () => state,

  markVerseRead(ref: ChapterRef, id: string) {
    const before = state.read[ref];
    const after = withVerseRead(before, id);
    if (after !== before) update({ ...state, read: { ...state.read, [ref]: after } });
  },

  /** Marks every verse of the chapter read (a plan day completed on arrival, F16). `ids` are this version's verses. */
  markChapterRead(ref: ChapterRef, ids: string[]) {
    const before = state.read[ref];
    if (isChapterFinished(before, ids)) return;
    update({ ...state, read: { ...state.read, [ref]: [...new Set([...(before ?? []), ...ids])] } });
  },

  /** Clears the chapter's read verses (chapter page, F7), in every version. Likes and the resume point stay. */
  markChapterUnread(ref: ChapterRef) {
    const read = withoutChapter(state.read, ref);
    if (read !== state.read) update({ ...state, read });
  },

  /** Opens Lire on a chapter picked in the book picker: moves the resume point and asks Lire to reopen there. */
  goToChapter(ref: ChapterRef, firstVerseId: string) {
    jumps += 1;
    update({ ...state, resume: `${ref}.${firstVerseId}` });
  },

  /** Returns the new like state. */
  toggleLike(key: string): boolean {
    const likes = { ...state.likes };
    const on = !likes[key];
    if (on) likes[key] = true;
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
