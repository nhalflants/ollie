// Builds assets/bible/bible.db, the read-only Bible database the app copies and queries one chapter at a time
// (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).
//
// Usage:  npm run build:bible                 (fails if the versification snapshot changed)
//         npm run build:bible -- --update-diff (accepts and saves the new snapshot)
// Input:  every source in scripts/bible-db/sources.mjs, and data/testaments.json.
// Output: assets/bible/bible.db (schema in scripts/bible-db/schema.sql)
//         src/data/bible/bible-db.json → { "name": "bible-<hash>.db" }, the name the app copies the file under:
//         SQLiteProvider keeps an existing copy, so new text needs a new name.
//         scripts/bible-db/versification-diff.json, with --update-diff.
//
// Verse keys are shared by every version: BOOK.CHAPTER.VERSE plus an optional letter ("EST.4.17a").
// Lettered labels become a suffix, a range ("3-4") keeps its label on its first verse, and KEY_REMAPS move
// JND Daniel 3:24–33 to 3:91–100 (AELF's numbering, which includes the Greek additions 3:24–90).
// The versification snapshot lists every key one version has and another lacks: review any change before accepting it.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { bibleDbName, versificationDiff, versionRows } from "./bible-db/rows.mjs";
import { KEY_REMAPS, SOURCES } from "./bible-db/sources.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const updateDiff = process.argv.includes("--update-diff");

const testaments = readJson("data/testaments.json");
const all = SOURCES.map(({ id, file }) => versionRows(id, readJson(file), testaments, KEY_REMAPS[id]));

// ── Versification snapshot ──────────────────────────────────────────────────────────────
const diffPath = join(root, "scripts/bible-db/versification-diff.json");
const diff = versificationDiff(all);
if (updateDiff) {
  writeFileSync(diffPath, `${JSON.stringify(diff, null, 2)}\n`);
  console.log(`Saved ${diffPath}`);
} else if (!existsSync(diffPath)) {
  console.error("No versification snapshot yet. Run `npm run build:bible -- --update-diff` and review it.");
  process.exit(1);
} else {
  const saved = JSON.parse(readFileSync(diffPath, "utf8"));
  const changes = [];
  for (const pair of new Set([...Object.keys(saved), ...Object.keys(diff)])) {
    const before = new Set(saved[pair] ?? []);
    const after = new Set(diff[pair] ?? []);
    for (const key of after) if (!before.has(key)) changes.push(`+ ${pair} ${key}`);
    for (const key of before) if (!after.has(key)) changes.push(`- ${pair} ${key}`);
  }
  if (changes.length > 0) {
    console.error(`The versification snapshot changed:\n${changes.join("\n")}`);
    console.error("Check that no verse moved, then run `npm run build:bible -- --update-diff`.");
    process.exit(1);
  }
}

// ── Database ────────────────────────────────────────────────────────────────────────────
const dbPath = join(root, "assets/bible/bible.db");
mkdirSync(dirname(dbPath), { recursive: true });
rmSync(dbPath, { force: true });
const db = new DatabaseSync(dbPath);
const schema = readFileSync(join(root, "scripts/bible-db/schema.sql"), "utf8");
db.exec(schema);

const insertVersion = db.prepare("INSERT INTO versions (id, title, copyright) VALUES (?, ?, ?)");
const insertBook = db.prepare("INSERT INTO books (version, code, position, name, testament) VALUES (?, ?, ?, ?, ?)");
const insertChapter = db.prepare("INSERT INTO chapters (version, book, chapter, verse_count) VALUES (?, ?, ?, ?)");
const insertVerse = db.prepare(
  "INSERT INTO verses (version, book, chapter, verse, suffix, label, text) VALUES (?, ?, ?, ?, ?, ?, ?)",
);

db.exec("BEGIN");
for (const { version, books, chapters, verses } of all) {
  const id = version.id;
  insertVersion.run(id, version.title, version.copyright);
  for (const b of books) insertBook.run(id, b.code, b.position, b.name, b.testament);
  for (const c of chapters) insertChapter.run(id, c.book, c.chapter, c.verse_count);
  for (const v of verses) insertVerse.run(id, v.book, v.chapter, v.verse, v.suffix, v.label, v.text);
  console.log(`${id}: ${books.length} books, ${chapters.length} chapters, ${verses.length} verses`);
}
db.exec("COMMIT");

const violations = db.prepare("PRAGMA foreign_key_check").all();
if (violations.length > 0) {
  console.error("Foreign key violations:", violations.slice(0, 10));
  process.exit(1);
}
db.exec("VACUUM");
db.close();

const name = bibleDbName(all, schema);
writeFileSync(join(root, "src/data/bible/bible-db.json"), `${JSON.stringify({ name }, null, 2)}\n`);
console.log(`Wrote assets/bible/bible.db as ${name}`);
