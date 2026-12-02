// Builds data/aelf.json, the French liturgical translation published by AELF,
// in the same shape as data/jnd.json, plus data/aelf-book-names.json.
// Source: the chapter pages of https://www.aelf.org/bible (one page per chapter, every verse on it).
//
// Usage:  node scripts/build-aelf.mjs [--refresh]
//   Pages are cached in .cache/aelf/ (git-ignored); a second run is offline.
//   --refresh downloads every page again.
//
// Output: data/aelf.json → { meta, verses: [{ code, short_code, book, chapter, verse, label?, text }] }
//   code        3-letter code shared by every version (GEN … REV, plus TOB JDT 1MA 2MA WIS SIR BAR LJE)
//   short_code  AELF's abbreviation in capitals when it has 2 characters (MT, 1S), else `code`
//   verse       the printed verse number. Lettered verses keep their number ("17a" → 17) and range
//               verses keep their first number ("3-4" → 3), so several entries can share one number.
//   label       only when the printed number is not just `verse`: "17a", "3-4".
//   verse 0     a paragraph the site prints before verse 1 (a heading such as "Alléluia !",
//               the Sirach prologue, the Letter of Jeremiah's title).
//   text        lines of poetry are kept, separated by "\n". Psalm chant marks (*) are removed.
//
// Psalms are renumbered from AELF's liturgical (Greek) numbering to the Hebrew numbering used by
// jnd.json, so PSA.23 is the shepherd psalm in both versions. Verse numbers inside a psalm already match.
// Single-chapter books that AELF numbers 0 (Abdias, Letter of Jeremiah) become chapter 1.
//
// The AELF text is © AELF, Paris. It is not public domain like jnd.json.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.aelf.org";
const CACHE = join(root, ".cache/aelf");
const DELAY_MS = 600; // between network requests, to stay polite to aelf.org
const refresh = process.argv.includes("--refresh");

// [code, AELF abbreviation (URL segment), short book name], in Catholic canonical order.
const BOOKS = [
  ["GEN", "Gn", "Genèse"],
  ["EXO", "Ex", "Exode"],
  ["LEV", "Lv", "Lévitique"],
  ["NUM", "Nb", "Nombres"],
  ["DEU", "Dt", "Deutéronome"],
  ["JOS", "Jos", "Josué"],
  ["JDG", "Jg", "Juges"],
  ["RUT", "Rt", "Ruth"],
  ["1SA", "1S", "1 Samuel"],
  ["2SA", "2S", "2 Samuel"],
  ["1KI", "1R", "1 Rois"],
  ["2KI", "2R", "2 Rois"],
  ["1CH", "1Ch", "1 Chroniques"],
  ["2CH", "2Ch", "2 Chroniques"],
  ["EZR", "Esd", "Esdras"],
  ["NEH", "Ne", "Néhémie"],
  ["TOB", "Tb", "Tobie"],
  ["JDT", "Jdt", "Judith"],
  ["EST", "Est", "Esther"],
  ["1MA", "1M", "1 Maccabées"],
  ["2MA", "2M", "2 Maccabées"],
  ["JOB", "Jb", "Job"],
  ["PSA", "Ps", "Psaumes"],
  ["PRO", "Pr", "Proverbes"],
  ["ECC", "Qo", "Ecclésiaste"],
  ["SNG", "Ct", "Cantique des cantiques"],
  ["WIS", "Sg", "Sagesse"],
  ["SIR", "Si", "Ben Sira"],
  ["ISA", "Is", "Isaïe"],
  ["JER", "Jr", "Jérémie"],
  ["LAM", "Lm", "Lamentations"],
  ["BAR", "Ba", "Baruch"],
  ["LJE", "XXX", "Lettre de Jérémie"],
  ["EZK", "Ez", "Ézékiel"],
  ["DAN", "Dn", "Daniel"],
  ["HOS", "Os", "Osée"],
  ["JOL", "Jl", "Joël"],
  ["AMO", "Am", "Amos"],
  ["OBA", "Ab", "Abdias"],
  ["JON", "Jon", "Jonas"],
  ["MIC", "Mi", "Michée"],
  ["NAM", "Na", "Nahum"],
  ["HAB", "Ha", "Habaquc"],
  ["ZEP", "So", "Sophonie"],
  ["HAG", "Ag", "Aggée"],
  ["ZEC", "Za", "Zacharie"],
  ["MAL", "Ml", "Malachie"],
  ["MAT", "Mt", "Matthieu"],
  ["MRK", "Mc", "Marc"],
  ["LUK", "Lc", "Luc"],
  ["JHN", "Jn", "Jean"],
  ["ACT", "Ac", "Actes"],
  ["ROM", "Rm", "Romains"],
  ["1CO", "1Co", "1 Corinthiens"],
  ["2CO", "2Co", "2 Corinthiens"],
  ["GAL", "Ga", "Galates"],
  ["EPH", "Ep", "Éphésiens"],
  ["PHP", "Ph", "Philippiens"],
  ["COL", "Col", "Colossiens"],
  ["1TH", "1Th", "1 Thessaloniciens"],
  ["2TH", "2Th", "2 Thessaloniciens"],
  ["1TI", "1Tm", "1 Timothée"],
  ["2TI", "2Tm", "2 Timothée"],
  ["TIT", "Tt", "Tite"],
  ["PHM", "Phm", "Philémon"],
  ["HEB", "He", "Hébreux"],
  ["JAS", "Jc", "Jacques"],
  ["1PE", "1P", "1 Pierre"],
  ["2PE", "2P", "2 Pierre"],
  ["1JN", "1Jn", "1 Jean"],
  ["2JN", "2Jn", "2 Jean"],
  ["3JN", "3Jn", "3 Jean"],
  ["JUD", "Jude", "Jude"],
  ["REV", "Ap", "Apocalypse"],
];

const shortCode = (code, abbr) => (abbr.length === 2 ? abbr.toUpperCase() : code);

// AELF liturgical (Greek) psalm number → Hebrew number. 114+115 form Hebrew 116 and 146+147 form
// Hebrew 147; AELF already numbers their verses as one psalm (115 starts at 10, 147 at 12).
function hebrewPsalm(liturgical) {
  if (liturgical === "9A") return 9;
  if (liturgical === "9B") return 10;
  if (liturgical === "113A") return 114;
  if (liturgical === "113B") return 115;
  const n = Number(liturgical);
  if (!Number.isInteger(n) || n < 1 || n > 150) throw new Error(`Unknown psalm ${liturgical}`);
  if (n <= 8 || n >= 148) return n;
  if (n <= 112) return n + 1;
  if (n <= 115) return 116;
  if (n <= 145) return n + 1;
  return 147;
}

// ── Fetching ────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lastRequest = 0;

async function page(path) {
  const file = join(CACHE, path === "/bible" ? "index.html" : `${path.replace("/bible/", "")}.html`);
  if (!refresh && existsSync(file)) return readFileSync(file, "utf8");
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, lastRequest + DELAY_MS - Date.now()));
    lastRequest = Date.now();
    try {
      const res = await fetch(SITE + path, {
        headers: { "User-Agent": "bible-app-build-script/1.0" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const marker = path === "/bible" ? "/bible/Mt/1" : "<h1";
      if (!html.includes(marker)) throw new Error(`no "${marker}" on the page, not a Bible page`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);
      return html;
    } catch (error) {
      if (attempt >= 3) throw new Error(`${SITE + path}: ${error.message}`);
      await sleep(2000 * attempt);
    }
  }
}

// ── Parsing ─────────────────────────────────────────────────────────────────

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
    e[0] === "#"
      ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      : (ENTITIES[e.toLowerCase()] ?? m),
  );

function cleanText(html, { psalm }) {
  let text = decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""));
  if (psalm) text = text.replace(/[ \t ]*\*/g, "");
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t\r]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

// "01" → {verse: 1}; "17A" → {verse: 17, label: "17a"}; "03-04" → {verse: 3, label: "3-4"}; "00" → {verse: 0}
function parseNumber(raw) {
  const s = raw.trim().toLowerCase();
  let m = s.match(/^0*(\d+)([a-z]*)$/);
  if (m) return m[2] ? { verse: Number(m[1]), label: `${Number(m[1])}${m[2]}` } : { verse: Number(m[1]) };
  m = s.match(/^0*(\d+)-0*(\d+)$/);
  if (m) return { verse: Number(m[1]), label: `${Number(m[1])}-${Number(m[2])}` };
  throw new Error(`Unreadable verse number "${raw}"`);
}

const report = { dropped: [], unmatched: [], merged: [] };

// Returns [{ verse, label?, text }] in page order.
function parseChapter(html, where, { psalm }) {
  const start = html.indexOf("<h1");
  const end = html.indexOf("<footer", start);
  const body = html.slice(start, end === -1 ? undefined : end);
  const verses = [];
  for (const [, inner] of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    const m = inner.match(/^\s*<span class="(?:verse_number|text-danger)">([^<]*)<\/span>([\s\S]*)$/);
    if (!m) {
      const text = cleanText(inner, { psalm });
      if (text) report.unmatched.push(`${where}: ${text.slice(0, 80)}`);
      continue;
    }
    const innerNumbers = [...m[2].matchAll(/<span class="(?:verse_number|text-danger)">([^<]*)<\/span>/g)];
    if (innerNumbers.length) report.merged.push(`${where} ${m[1]} also holds ${innerNumbers.map((n) => n[1]).join(", ")}`);
    const text = cleanText(m[2], { psalm });
    if (!/\p{L}/u.test(text)) {
      report.dropped.push(`${where} ${m[1]}: ${JSON.stringify(text)}`);
      continue;
    }
    verses.push({ ...parseNumber(m[1]), text });
  }
  if (verses.length === 0) throw new Error(`${where}: no verses found`);
  return verses;
}

// Chapter segments linked from a book page's chapter menu, plus the page itself.
function chapterSegments(html, abbr, first) {
  const segments = new Set([first]);
  const re = /href="\/bible\/([^"/]+)\/([^"/]+)"\s+title="Accéder\s+au\s+chapitre/g;
  for (const [, a, ch] of html.matchAll(re)) if (a === abbr) segments.add(ch);
  return [...segments].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
}

// ── Build ───────────────────────────────────────────────────────────────────

const testaments = JSON.parse(readFileSync(join(root, "data/testaments.json"), "utf8"));
const codes = BOOKS.map(([code]) => code);
const missing = [...codes.filter((c) => !testaments[c]), ...Object.keys(testaments).filter((c) => !codes.includes(c))];
if (missing.length) throw new Error(`data/testaments.json and BOOKS disagree on: ${missing.join(", ")}`);
const shorts = BOOKS.map(([code, abbr]) => shortCode(code, abbr));
if (new Set(shorts).size !== shorts.length) throw new Error("short_code values are not unique");

const index = await page("/bible");
const firstPage = {}; // AELF abbreviation → first chapter segment
const fullNames = {}; // code → full name as AELF titles it
for (const [, abbr, ch, title] of index.matchAll(/href="\/bible\/([^"/]+)\/([^"/]+)"\s+title="Accéder\s+à\s*:\s*([^"]+)"/g)) {
  firstPage[abbr] ??= ch;
  const book = BOOKS.find(([, a]) => a === abbr);
  if (book) fullNames[book[0]] ??= decode(title).trim();
}
fullNames.PSA = "Livre des Psaumes";
const psalmSegments = [...index.matchAll(/href="\/bible\/Ps\/([^"/]+)"\s+title="Accéder\s+au\s+psaume/g)].map((m) => m[1]);
if (psalmSegments.length !== 152) throw new Error(`Expected 152 psalm pages, found ${psalmSegments.length}`);

const verses = [];
let pages = 0;
for (const [code, abbr, name] of BOOKS) {
  const short_code = shortCode(code, abbr);
  const psalm = code === "PSA";
  let segments;
  if (psalm) segments = psalmSegments;
  else {
    if (!firstPage[abbr]) throw new Error(`${abbr} is not on ${SITE}/bible`);
    segments = chapterSegments(await page(`/bible/${abbr}/${firstPage[abbr]}`), abbr, firstPage[abbr]);
  }
  const singleZero = segments.length === 1 && segments[0] === "0";
  const book = [];
  for (const segment of segments) {
    const html = await page(`/bible/${abbr}/${segment}`);
    pages++;
    process.stdout.write(`\r\x1b[K${code} ${segment}`);
    const chapter = psalm ? hebrewPsalm(segment) : singleZero ? 1 : Number(segment);
    if (!Number.isInteger(chapter)) throw new Error(`${abbr} ${segment}: chapter is not a number`);
    for (const v of parseChapter(html, `${abbr} ${segment}`, { psalm })) {
      book.push({ code, short_code, book: name, chapter, verse: v.verse, ...(v.label && { label: v.label }), text: v.text });
    }
  }
  book.sort((a, b) => a.chapter - b.chapter); // stable: page order is kept inside a chapter
  verses.push(...book);
}
process.stdout.write("\r\x1b[K");

// Every printed reference must be unique.
const seen = new Map();
for (const v of verses) {
  const key = `${v.code}.${v.chapter}.${v.label ?? v.verse}`;
  if (seen.has(key)) throw new Error(`Duplicate verse ${key}`);
  seen.set(key, true);
}
const psalms = new Set(verses.filter((v) => v.code === "PSA").map((v) => v.chapter));
if (psalms.size !== 150) throw new Error(`Expected 150 psalms, found ${psalms.size}`);

const today = new Date().toISOString().slice(0, 10);
const meta = {
  id: "aelf",
  title: "Bible de la liturgie (AELF)",
  title_short: "AELF",
  subtitle: "Traduction officielle liturgique",
  language: "fr",
  language_name: "Français",
  rights: {
    copyright: "© AELF, Paris",
    license: "",
    license_url: "",
    attribution: "Association épiscopale liturgique pour les pays francophones (AELF).",
  },
  build: {
    prepared: "Extrait de www.aelf.org par scripts/build-aelf.mjs",
    edition_url: `${SITE}/bible`,
    built: today,
  },
};
writeFileSync(join(root, "data/aelf.json"), `${JSON.stringify({ meta, verses }, null, 2)}\n`);
writeFileSync(
  join(root, "data/aelf-book-names.json"),
  `${JSON.stringify(Object.fromEntries(codes.map((c) => [c, fullNames[c]])), null, 2)}\n`,
);

const chapters = new Set(verses.map((v) => `${v.code}.${v.chapter}`)).size;
console.log(`${BOOKS.length} books, ${chapters} chapters, ${verses.length} verses from ${pages} pages`);
console.log(`${verses.filter((v) => v.label).length} labelled verses, ${verses.filter((v) => v.verse === 0).length} verse-0 paragraphs`);
for (const line of report.dropped) console.log(`dropped (no letters) ${line}`);
for (const line of report.unmatched) console.log(`ignored (no verse number) ${line}`);
for (const line of report.merged) console.log(`kept as one verse, as the site prints it: ${line}`);
const unnamed = codes.filter((c) => !fullNames[c]);
if (unnamed.length) console.log(`no full name on the index for: ${unnamed.join(", ")}`);
