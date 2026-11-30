// On-device reading state (features F3 "Reading progress rules", F15 offline-first):
// which verses are read, private Amens, the resume point and reader settings.
// Persisted with the expo-sqlite localStorage polyfill; components subscribe with `useReading`.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "lamp.reading.v1";

type ReadingState = {
  /**
   * Per-chapter read bitset, keyed "GEN.1". Character i is "1" when verse i + 1 has been read.
   * Stored as a string so it stays readable while debugging; swap for a packed bitset if size matters.
   */
  read: Record<string, string>;
  /** Private Amens (no counts in MVP), keyed "GEN.1.3". */
  amens: Record<string, true>;
  /** Last settled verse, "GEN.1.3". */
  resume: string | null;
  settings: {
    /** "Feel each verse": selection haptic when a slide settles (design-system §9). */
    verseHaptics: boolean;
  };
};

const DEFAULT_STATE: ReadingState = {
  read: {},
  amens: {},
  resume: null,
  settings: { verseHaptics: true },
};

function load(): ReadingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = JSON.parse(raw) as Partial<ReadingState>;
    return { ...DEFAULT_STATE, ...saved, settings: { ...DEFAULT_STATE.settings, ...saved.settings } };
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(next: ReadingState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Subscribe to a slice of the reading state. The selector must return a primitive or a stable reference. */
export function useReading<T>(selector: (s: ReadingState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export const readingStore = {
  get: () => state,

  markVerseRead(chapterKey: string, verse: number) {
    const mask = state.read[chapterKey] ?? "";
    if (mask[verse - 1] === "1") return;
    const chars = mask.padEnd(verse, "0").split("");
    chars[verse - 1] = "1";
    update({ ...state, read: { ...state.read, [chapterKey]: chars.join("") } });
  },

  /** Returns the new Amen state. */
  toggleAmen(refKey: string): boolean {
    const amens = { ...state.amens };
    const on = !amens[refKey];
    if (on) amens[refKey] = true;
    else delete amens[refKey];
    update({ ...state, amens });
    return on;
  },

  setResume(refKey: string) {
    if (state.resume !== refKey) update({ ...state, resume: refKey });
  },
};

/** Number of verses read in a chapter. */
export function countRead(mask: string | undefined): number {
  let n = 0;
  for (const c of mask ?? "") if (c === "1") n++;
  return n;
}

/**
 * A chapter is finished when every verse with text has been read
 * (product decision 2026-11-30; replaces the earlier "80% read + chapter end reached" rule).
 */
export function isChapterFinished(mask: string | undefined, verses: string[]): boolean {
  return verses.every((text, i) => text === "" || mask?.[i] === "1");
}
