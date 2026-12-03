// Builds assets/study/study.db, the read-only verse-study database the app copies and queries one chapter at a time
// (spec: docs/superpowers/specs/2026-12-03-study-database-design.md).
//
// Usage:  npm run build:study
// Input:  every data/studies/<BOOK>/*.json written by the biblical-researcher agent. Each one is checked with
//         validateStudy (scripts/validate-study.mjs) first: any error stops the build, warnings are printed.
// Output: assets/study/study.db (schema in scripts/study-db/schema.sql, rows from scripts/study-db/rows.mjs)
//         src/data/study/study-db.json → { "name": "study-<hash>.db" }, the name the app copies the file under:
//         SQLiteProvider keeps an existing copy, so new studies need a new name. Kept apart from bible.db so a new
//         batch of studies doesn't make the app copy the Bible text again.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { studyDbName, studyDbRows } from "./study-db/rows.mjs";
import { validateStudy } from "./validate-study.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const studiesDir = join(root, "data/studies");

// ── Read and validate ───────────────────────────────────────────────────────────────────
const files = readdirSync(studiesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) =>
    readdirSync(join(studiesDir, d.name))
      .filter((f) => f.endsWith(".json"))
      .map((f) => join(studiesDir, d.name, f)),
  )
  .sort();

const studies = [];
let failed = false;
for (const file of files) {
  const name = relative(root, file);
  let study;
  try {
    study = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`✗ ${name}: not valid JSON (${e.message})`);
    failed = true;
    continue;
  }
  const { errors, warnings } = validateStudy(study);
  for (const w of warnings) console.warn(`  warning: ${name}: ${w}`);
  for (const e of errors) console.error(`✗ ${name}: ${e}`);
  if (errors.length) failed = true;
  else studies.push(study);
}
if (failed) {
  console.error("Fix the studies above, then rebuild.");
  process.exit(1);
}

let rows;
try {
  rows = studyDbRows(studies);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}

// ── Database ────────────────────────────────────────────────────────────────────────────
const dbPath = join(root, "assets/study/study.db");
mkdirSync(dirname(dbPath), { recursive: true });
rmSync(dbPath, { force: true });
const db = new DatabaseSync(dbPath);
const schema = readFileSync(join(root, "scripts/study-db/schema.sql"), "utf8");
db.exec(schema);

const insert = (table, sample) => {
  const columns = Object.keys(sample);
  const stmt = db.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`);
  return (row) => stmt.run(...columns.map((c) => row[c]));
};

db.exec("BEGIN");
if (rows.studies.length > 0) {
  const insertStudy = insert("verse_studies", rows.studies[0]);
  for (const row of rows.studies) insertStudy(row);
}
if (rows.crossRefs.length > 0) {
  const insertCrossRef = insert("verse_study_cross_refs", rows.crossRefs[0]);
  for (const row of rows.crossRefs) insertCrossRef(row);
}
db.exec("COMMIT");

const violations = db.prepare("PRAGMA foreign_key_check").all();
if (violations.length > 0) {
  console.error("Foreign key violations:", violations.slice(0, 10));
  process.exit(1);
}
db.exec("VACUUM");
db.close();

const name = studyDbName(rows, schema);
const manifest = join(root, "src/data/study/study-db.json");
mkdirSync(dirname(manifest), { recursive: true });
writeFileSync(manifest, `${JSON.stringify({ name }, null, 2)}\n`);
console.log(`${rows.studies.length} studies, ${rows.crossRefs.length} cross-references`);
console.log(`Wrote assets/study/study.db as ${name}`);
