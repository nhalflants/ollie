// The Bible versions built into assets/bible/bible.db (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).
//
// AELF text is © AELF and needs permission before shipping: remove it here and run `npm run build:bible`
// before any TestFlight or App Store build until permission is granted.

/** Each version's id and its normalised JSON source (`{ meta, verses: [{ code, book, chapter, verse, label?, text }] }`). */
export const SOURCES = [
  { id: "jnd", file: "data/jnd.json" },
  { id: "aelf", file: "data/aelf.json" },
];

/**
 * Rows whose shared verse key differs from their own address. JND Daniel 3:24–33 follow the Hebrew numbering;
 * AELF numbers the Greek additions 3:24–90, so the same verses are 3:91–100 there. JND rows keep "24"…"33" as label.
 */
export const KEY_REMAPS = {
  jnd: [{ book: "DAN", chapter: 3, first: 24, last: 33, offset: 67 }],
};
