// Turns verse studies (data/studies/<BOOK>/<KEY>.json, prompts/verse_study.schema.json) into the rows of
// assets/study/study.db (schema.sql here; spec: docs/superpowers/specs/2026-12-03-study-database-design.md).
// Kept: each section's content and confidence, and each cross-reference's target and relationship.
// Dropped: statuses, sources, original-language terms, the verse text and generation metadata.

import { createHash } from "node:crypto";

import { parseKey } from "../study/bible.mjs";

/** Section names in column order; `application` sits beside `sections` in the study JSON. */
export const STUDY_SECTIONS = [
  "biblical_meaning",
  "historical_context",
  "original_language",
  "life_in_biblical_times",
  "did_you_know",
  "theological_significance",
  "application",
];

const keyOf = ({ language, book, chapter, verse, suffix }) => `${language} ${book}.${chapter}.${verse}${suffix}`;
const targetOf = ({ to_book, to_chapter, to_verse_start, to_verse_end }) =>
  `${to_book}.${to_chapter}.${to_verse_start}${to_verse_end === to_verse_start ? "" : `-${to_verse_end}`}`;

/** One study's row and its cross-reference rows. */
export function studyRows(study) {
  const { book, chapter, from } = parseKey(study.reference);
  const key = { language: study.language, book, chapter, verse: from, suffix: "" };

  const row = { ...key };
  for (const name of STUDY_SECTIONS) {
    const section = name === "application" ? study.application : study.sections[name];
    const ok = section.status === "ok";
    row[name] = ok ? section.content : null;
    row[`${name}_confidence`] = ok ? section.confidence : null;
  }

  const crossRefs = study.cross_references.map(({ reference, relationship }) => {
    const target = parseKey(reference);
    return {
      ...key,
      to_book: target.book,
      to_chapter: target.chapter,
      to_verse_start: target.from,
      to_verse_end: target.to,
      relationship,
    };
  });

  return { study: row, crossRefs };
}

/** Every study's rows, sorted by key. Throws on a verse studied twice or a passage cited twice by one study. */
export function studyDbRows(studies) {
  const rows = studies.map(studyRows).sort((a, b) => compareKeys(a.study, b.study));
  const seen = new Set();
  for (const { study, crossRefs } of rows) {
    const key = keyOf(study);
    if (seen.has(key)) throw new Error(`Two studies for ${key}`);
    seen.add(key);
    const targets = new Set();
    for (const ref of crossRefs) {
      const target = targetOf(ref);
      if (targets.has(target)) throw new Error(`${key} cites ${target} twice`);
      targets.add(target);
    }
  }
  return { studies: rows.map((r) => r.study), crossRefs: rows.flatMap((r) => r.crossRefs) };
}

function compareKeys(a, b) {
  for (const k of ["language", "book", "chapter", "verse", "suffix"]) {
    if (a[k] < b[k]) return -1;
    if (a[k] > b[k]) return 1;
  }
  return 0;
}

/** The name the app copies the database under: new content, new name (SQLiteProvider keeps an existing copy). */
export function studyDbName(rows, schema = "") {
  return `study-${createHash("sha256").update(schema).update(JSON.stringify(rows)).digest("hex").slice(0, 12)}.db`;
}
