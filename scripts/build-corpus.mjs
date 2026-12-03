// Builds the commentary corpus an AI agent reads to analyse a verse: one Markdown file per source and
// chapter, and one index per book that maps each verse key to the exact lines commenting on it.
// Design: docs/superpowers/specs/2026-12-02-commentary-corpus-design.md
// Source pages: https://bible-strong.app/commentary/fr/<source>/<book>/<chapter> (book in lowercase).
//
// Usage:  npm run build:corpus -- [--book GEN] [--chapters 1-50 | 3] [--sources acbc,aquifer-fr] [--refresh]
//   Defaults: GEN, chapter 1, every source in data/corpus/sources.json.
//   Pages are cached in .cache/bible-strong/<source>/<book>/<chapter>.html (git-ignored); a second run
//   is offline. --refresh downloads them again. At most one request per second (robots.txt asks
//   ClaudeBot for Crawl-delay: 1). A 404 is skipped and reported; any other error stops the run, and
//   the index is still rebuilt from the chapter files on disk. Chapters are checked before any fetch.
//
// Output:
//   data/corpus/sources.json  [{ id, title, author, language, rights, url }], in index order. A missing
//                             source is added from its page; a title, author or rights that changed on
//                             the site is reported and the file's value kept.
//   data/corpus/commentary/<source>/<BOOK>/<NNN>.md
//     Front matter (source, title, author, rights, book, chapter, url), then one section per commented
//     range in page order: "## <key> — <site heading>". Keys: GEN.1.1 (one verse), GEN.1.1-31 (range),
//     GEN.intro (the book introduction the site files as verse 0). No date, so reruns change nothing.
//     A section the site files as v0-N (N > 0) is read as v1-N, and sections on the same range are
//     merged into one; overlapping ranges stay separate.
//   data/corpus/index/<BOOK>.json
//     { book, intro: [{ source, file, lines, chars }], verses: { "GEN.1.1": [{ source, range, file,
//     lines, chars }] } }. `file` is relative to data/corpus/; `lines` is 1-based and inclusive, from the
//     heading to the section's last line. A range is listed under every verse it covers. Verses in
//     canonical order; entries by source order, then file, then line. Rebuilt from every chapter file
//     of the book on disk, so chapters scraped earlier stay in the index.
//
// Text (scripts/corpus/html-to-text.mjs): paragraphs and list items kept, links become their visible
// text (no URLs), emphasis becomes Markdown, and every run of Hebrew or Greek letters becomes
// [Hebrew] or [Greek]: the site's Hebrew is stored with its word order reversed and its Greek is
// damaged, so no original-language script reaches the agent.
//
// Rights differ by source (CC BY-SA, public domain, all rights reserved): see sources.json and the spec.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildIndex, renderChapter } from "./corpus/chapter-file.mjs";
import { htmlToText } from "./corpus/html-to-text.mjs";
import { parsePage, rangeKey } from "./corpus/page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CORPUS = join(root, "data/corpus");
const SOURCES_FILE = join(CORPUS, "sources.json");
const CACHE = join(root, ".cache/bible-strong");
const SITE = "https://bible-strong.app";
const DELAY_MS = 1000;
const USAGE = "Usage: npm run build:corpus -- [--book GEN] [--chapters 1-50 | 3] [--sources a,b] [--refresh]";

// ── Arguments ───────────────────────────────────────────────────────────────

function fail(message) {
  console.error(`${message}\n${USAGE}`);
  process.exit(1);
}

function parseArgs(argv, sourceIds) {
  const options = { book: "GEN", chapters: [1], sources: sourceIds, refresh: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--refresh") {
      options.refresh = true;
      continue;
    }
    const value = argv[++i];
    if (value === undefined) fail(`${flag} needs a value`);
    if (flag === "--book") {
      if (!/^[A-Z0-9]{3}$/.test(value)) fail(`--book takes a 3-letter code like GEN, not "${value}"`);
      options.book = value;
    } else if (flag === "--chapters") {
      const match = value.match(/^(\d+)(?:-(\d+))?$/);
      const [first, last] = match ? [Number(match[1]), Number(match[2] ?? match[1])] : [0, -1];
      if (first < 1 || last < first) fail(`--chapters takes a chapter or a range like 1-50, not "${value}"`);
      options.chapters = Array.from({ length: last - first + 1 }, (_, n) => first + n);
    } else if (flag === "--sources") {
      options.sources = value.split(",");
      const unknown = options.sources.filter((id) => !sourceIds.includes(id));
      if (unknown.length) fail(`unknown source ${unknown.join(", ")}; known: ${sourceIds.join(", ")}`);
    } else {
      fail(`unknown option ${flag}`);
    }
  }
  return options;
}

// ── Fetching ────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lastRequest = 0;
let requests = 0;

/** The page's HTML, from the cache or the site; null when the site answers 404. */
async function page(url, file, refresh) {
  if (!refresh && existsSync(file)) return readFileSync(file, "utf8");
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, lastRequest + DELAY_MS - Date.now()));
    lastRequest = Date.now();
    requests++;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "bible-app-build-script/1.0" },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (!html.includes("<article")) throw new Error("no <article> on the page, not a commentary page");
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);
      return html;
    } catch (error) {
      if (attempt >= 3) throw new Error(`${url}: ${error.message}`);
      await sleep(2000 * attempt);
    }
  }
}

// ── Build ───────────────────────────────────────────────────────────────────

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const writeIfChanged = (file, text) => {
  if (existsSync(file) && readFileSync(file, "utf8") === text) return false;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  return true;
};
const pad = (chapter) => String(chapter).padStart(3, "0");

function verseCounts(book) {
  const counts = new Map();
  for (const { code, chapter, verse } of readJson(join(root, "data/jnd.json")).verses) {
    if (code === book) counts.set(chapter, Math.max(counts.get(chapter) ?? 0, verse));
  }
  if (!counts.size) throw new Error(`${book} is not a book of data/jnd.json`);
  return counts;
}

// Index: every chapter file of the book on disk, whichever run wrote it.
function writeIndex(book, sources) {
  const files = [];
  for (const { id } of sources) {
    const dir = join(CORPUS, "commentary", id, book);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
      files.push({ source: id, file: `commentary/${id}/${book}/${name}`, markdown: readFileSync(join(dir, name), "utf8") });
    }
  }
  const index = buildIndex(book, files, sources.map((s) => s.id));
  for (const entry of [...index.intro, ...Object.values(index.verses).flat()]) {
    const line = files.find((f) => f.file === entry.file).markdown.split("\n")[entry.lines[0] - 1];
    if (!line.startsWith("## ")) throw new Error(`index: ${entry.file} line ${entry.lines[0]} is not a heading`);
  }
  writeIfChanged(join(CORPUS, "index", `${book}.json`), `${JSON.stringify(index, null, 2)}\n`);
  return index;
}

async function main() {
  if (!existsSync(SOURCES_FILE)) fail("data/corpus/sources.json is missing: it lists the sources to scrape.");
  const sources = readJson(SOURCES_FILE);
  if (!Array.isArray(sources) || !sources.length) fail("data/corpus/sources.json lists no source.");
  const options = parseArgs(process.argv.slice(2), sources.map((s) => s.id));
  const { book, chapters, refresh } = options;
  const counts = verseCounts(book);
  const missing = chapters.filter((chapter) => !counts.has(chapter));
  if (missing.length) throw new Error(`${book} has no chapter ${missing.join(", ")}`);
  const report = [];
  let sourcesChanged = false;
  let index;

  // Whatever happens, sources.json and the index match the chapter files on disk.
  try {
    for (const id of options.sources) {
      const source = sources.find((s) => s.id === id);
      const totals = { id, chapters: 0, sections: 0, hebrew: 0, greek: 0, unknownTags: new Set(), unknownEntities: new Set() };
      for (const chapter of chapters) {
        const url = source.url.replace("{book}", book.toLowerCase()).replace("{chapter}", chapter);
        const html = await page(url, join(CACHE, id, book.toLowerCase(), `${chapter}.html`), refresh);
        if (html === null) {
          console.warn(`skip ${id} ${book} ${chapter}: 404`);
          continue;
        }
        const parsed = parsePage(html);
        for (const field of ["title", "author", "rights"]) {
          if (!source[field]) {
            source[field] = parsed[field];
            sourcesChanged = true;
          } else if (source[field] !== parsed[field]) {
            console.warn(`${id}: ${field} on the site is now "${parsed[field]}"; sources.json keeps "${source[field]}"`);
          }
        }
        if (!parsed.sections.length) {
          console.warn(`skip ${id} ${book} ${chapter}: no sections on the page`);
          continue;
        }
        // Sections in page order. Two notes on the same range (the site can file "2:1-3" as both v0-3
        // and v1-3) become one section: the first heading, the bodies joined by a blank line.
        const merged = new Map();
        for (const { start: rawStart, end, heading, html: body } of parsed.sections) {
          // v0-0 is the book introduction. A range that starts at verse 0 but ends later is a note on
          // the chapter's first verses: the site's own heading says "2:1-3", so it starts at verse 1.
          const start = rawStart === 0 && end > 0 ? 1 : rawStart;
          const intro = start === 0 && end === 0;
          if (!intro && !(start >= 1 && start <= end && end <= counts.get(chapter))) {
            throw new Error(`${id} ${book} ${chapter}: section v${rawStart}-${end} lies outside the chapter`);
          }
          const { text, hebrew, greek, unknownTags, unknownEntities } = htmlToText(body);
          totals.hebrew += hebrew;
          totals.greek += greek;
          unknownTags.forEach((tag) => totals.unknownTags.add(tag));
          unknownEntities.forEach((name) => totals.unknownEntities.add(name));
          const key = rangeKey(book, chapter, start, end);
          if (merged.has(key)) merged.get(key).text += `\n\n${text}`;
          else merged.set(key, { key, heading, text });
        }
        const sections = [...merged.values()];
        const markdown = renderChapter({ ...source, source: id, book, chapter, url }, sections);
        writeIfChanged(join(CORPUS, "commentary", id, book, `${pad(chapter)}.md`), markdown);
        totals.chapters++;
        totals.sections += sections.length;
      }
      report.push(totals);
    }
  } finally {
    if (sourcesChanged) writeIfChanged(SOURCES_FILE, `${JSON.stringify(sources, null, 2)}\n`);
    index = writeIndex(book, sources);
  }

  for (const t of report) {
    let unknown = t.unknownTags.size ? `, unknown tags: ${[...t.unknownTags].sort().join(" ")}` : "";
    if (t.unknownEntities.size) unknown += `, unknown entities: ${[...t.unknownEntities].sort().join(" ")}`;
    console.log(`${t.id}: ${t.chapters} chapter(s), ${t.sections} sections, [Hebrew] ${t.hebrew}, [Greek] ${t.greek}${unknown}`);
  }
  console.log(`index/${book}.json: ${index.intro.length} intro, ${Object.keys(index.verses).length} verses; ${requests} network request(s)`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
