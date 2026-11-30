// Splits data/jnd.json (8 MB, whole Bible) into one small JSON file per book,
// so the app only bundles and parses the books it needs.
//
// Usage:  node scripts/build-bible.mjs GEN [EXO ...]
// Output: src/data/bible/<CODE>.json  →  { code, name, chapters: string[][] }
//         chapters[c - 1][v - 1] is the text of verse c:v ("" when the source has no text).

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const codes = process.argv.slice(2);
if (codes.length === 0) {
  console.error("Usage: node scripts/build-bible.mjs GEN [EXO ...]");
  process.exit(1);
}

const { verses } = JSON.parse(readFileSync(join(root, "data/jnd.json"), "utf8"));
const outDir = join(root, "src/data/bible");
mkdirSync(outDir, { recursive: true });

for (const code of codes) {
  const bookVerses = verses.filter((v) => v.code === code);
  if (bookVerses.length === 0) {
    console.error(`No verses found for ${code}`);
    process.exit(1);
  }
  const chapters = [];
  for (const v of bookVerses) {
    const chapter = (chapters[v.chapter - 1] ??= []);
    chapter[v.verse - 1] = (v.text ?? "").trim();
  }
  // Fill numbering gaps so verse numbers always match array positions.
  for (let c = 0; c < chapters.length; c++) {
    chapters[c] = Array.from(chapters[c] ?? [], (t) => t ?? "");
  }
  const book = { code, name: bookVerses[0].book, chapters };
  writeFileSync(join(outDir, `${code}.json`), JSON.stringify(book));
  console.log(`${code}: ${chapters.length} chapters, ${bookVerses.length} verses`);
}
