// Which scene a verse is shown on (design-system §3.2–3.3).
// Resolution order: verse override → chapter override → book default.

import type { SceneName } from "@/theme";
import overrides from "@/data/scenes.json";

const SCENE_OVERRIDES = overrides as Record<string, SceneName>;

/** §3.2 Genre → default scene, by book code. */
const GENRES: { scene: SceneName; books: string }[] = [
  { scene: "dawn", books: "GEN EXO LEV NUM DEU" },
  { scene: "stone", books: "JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST" },
  { scene: "dusk", books: "JOB PSA PRO ECC SNG" },
  { scene: "cosmos", books: "ISA JER LAM EZK DAN HOS JOL AMO OBA MIC NAM HAB ZEP HAG ZEC MAL REV" },
  { scene: "water", books: "JON ACT" },
  { scene: "dawn", books: "MAT MRK LUK JHN" },
];

const BOOK_DEFAULTS = new Map<string, SceneName>(
  GENRES.flatMap(({ scene, books }) => books.split(" ").map((code) => [code, scene] as const)),
);

export function resolveScene(book: string, chapter: number, verse: number): SceneName {
  return (
    SCENE_OVERRIDES[`${book}.${chapter}.${verse}`] ??
    SCENE_OVERRIDES[`${book}.${chapter}`] ??
    BOOK_DEFAULTS.get(book) ??
    "ink" // Epistles and anything unmapped
  );
}

/** The scene a chapter's Selah sits on: the chapter override or the book default. */
export function resolveChapterScene(book: string, chapter: number): SceneName {
  return SCENE_OVERRIDES[`${book}.${chapter}`] ?? BOOK_DEFAULTS.get(book) ?? "ink";
}
