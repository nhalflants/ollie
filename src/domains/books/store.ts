// Books domain store: on-device reading state (features F3 "Reading progress rules", F15 offline-first):
// which verses are read, private likes and the resume point.
// Persisted with the expo-sqlite localStorage polyfill; components subscribe with `useBookStore`.
// Pure helpers on this state (countRead, isChapterFinished) live in utils.ts.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

import { fullMask, isChapterFinished } from "./utils";

const STORAGE_KEY = "oliva.books.v1";

export type BookState = {
  /**
   * Per-chapter read bitset, keyed "GEN.1". Character i is "1" when verse i + 1 has been read.
   * Stored as a string so it stays readable while debugging; swap for a packed bitset if size matters.
   */
  read: Record<string, string>;
  /** Private likes (no counts in MVP), keyed "GEN.1.3". */
  likes: Record<string, true>;
  /** Last settled verse, "GEN.1.3". */
  resume: string | null;
};

const DEFAULT_STATE: BookState = {
  read: {},
  likes: {},
  resume: null,
};

function load(): BookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = JSON.parse(raw) as Partial<BookState>;
    return { ...DEFAULT_STATE, ...saved };
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(next: BookState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Subscribe to a slice of the books state. The selector must return a primitive or a stable reference. */
export function useBookStore<T>(selector: (s: BookState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export const bookStore = {
  get: () => state,

  markVerseRead(chapterKey: string, verse: number) {
    const mask = state.read[chapterKey] ?? "";
    if (mask[verse - 1] === "1") return;
    const chars = mask.padEnd(verse, "0").split("");
    chars[verse - 1] = "1";
    update({ ...state, read: { ...state.read, [chapterKey]: chars.join("") } });
  },

  /** Marks every verse with text read (a plan day completed on arrival, F16). */
  markChapterRead(chapterKey: string, verses: string[]) {
    if (isChapterFinished(state.read[chapterKey], verses)) return;
    update({ ...state, read: { ...state.read, [chapterKey]: fullMask(verses) } });
  },

  /** Returns the new like state. */
  toggleLike(refKey: string): boolean {
    const likes = { ...state.likes };
    const on = !likes[refKey];
    if (on) likes[refKey] = true;
    else delete likes[refKey];
    update({ ...state, likes });
    return on;
  },

  setResume(refKey: string) {
    if (state.resume !== refKey) update({ ...state, resume: refKey });
  },
};
