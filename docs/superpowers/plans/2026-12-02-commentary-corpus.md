---
title: Commentary corpus (implementation plan)
status: ready 2026-12-02
updated: 2026-12-02
read-when: Before building or reviewing the commentary corpus scraper and index.
related:
  - docs/superpowers/specs/2026-12-02-commentary-corpus-design.md # the spec this plan implements
  - scripts/build-aelf.mjs # cache and politeness pattern to follow
  - scripts/bible-db/rows.test.mjs # test style to follow
---

# Commentary Corpus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scrape Genesis 1 from three bible-strong.app commentaries into one Markdown file per source and chapter, plus a per-book index mapping each verse key to exact line ranges.

**Architecture:** Three pure modules under `scripts/corpus/` (HTML → text, page → sections, chapter file ↔ index), each with Node tests, and one CLI `scripts/build-corpus.mjs` that fetches with a cache, writes files and rebuilds the index from disk.

**Tech Stack:** Node (ESM `.mjs`, built-in `fetch`, `node:test`, `node:assert/strict`), no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-02-commentary-corpus-design.md`

## Global Constraints

- No new npm packages. Node built-ins only.
- Paths: `data/corpus/sources.json`, `data/corpus/commentary/<source>/<BOOK>/<NNN>.md` (3-digit chapter), `data/corpus/index/<BOOK>.json`, cache `.cache/bible-strong/<source>/<book-lowercase>/<chapter>.html`.
- Source ids, in this order: `aquifer-fr`, `acbc`, `bible-annotee`. URL: `https://bible-strong.app/commentary/fr/{source}/{book}/{chapter}`, book lowercase (`gen`).
- At most one request per second (`DELAY_MS = 1000`). User-Agent `bible-app-build-script/1.0` (same as `build-aelf.mjs`).
- Range keys: `GEN.1.1` (one verse), `GEN.1.1-31` (range), `GEN.intro` (site section `v0-0`). Heading line: `## <key> — <site heading>` (em dash U+2014).
- Placeholders exactly `[Hebrew]` and `[Greek]`. Hebrew: U+0590–05FF, U+FB1D–FB4F. Greek: U+0370–03FF, U+1F00–1FFF.
- Links become their visible text; URLs never appear in output.
- Index `file` is relative to `data/corpus/`; `lines` 1-based inclusive `[headingLine, lastNonBlankLine]`.
- No date in generated files: rerunning on unchanged pages changes nothing.
- Tests live next to the module as `*.test.mjs`; `npm test` already picks up `scripts/**/*.test.mjs`.
- Work on branch `feat/commentary-corpus`, created from the current HEAD.

## Review Focus

1. **Punctuation inside a Greek or Hebrew run** (`Κ.αι ειδεν`, `ΓΕΝΕΣΘΩ ΦΩΣ- και`): one placeholder per run, not one per fragment — test in Task 1.
2. **Emphasis with edge spaces** (`<b>la terre - </b>הארץ`): Markdown `**la terre -** [Hebrew]`, never `**la terre - **`, which does not render; empty emphasis disappears — test in Task 1.
3. **A paragraph that starts with `##`-like text or a verse number** must not be read back as a section heading — test in Task 3 (heading regex is strict).
4. **Rerun and later chapters:** scraping chapter 1 twice gives identical bytes; scraping chapter 2 later keeps chapter 1's entries in `GEN.json` — test in Task 3 (`buildIndex` from several files) and check in Task 4.
5. **A source with no page or no sections for a chapter** (404, empty article): no file written, index unaffected, reported — test in Task 2 (empty sections) and handled in Task 4.

---

### Task 1: Section HTML → Markdown text with placeholders

**Files:**
- Create: `scripts/corpus/html-to-text.mjs`
- Test: `scripts/corpus/html-to-text.test.mjs`

**Interfaces:**
- Produces: `htmlToText(html: string): { text: string, hebrew: number, greek: number, unknownTags: string[] }` — `hebrew`/`greek` count placeholders inserted; `unknownTags` lists distinct tag names outside the known set (`p li ul ol br a em i strong b span div`), lowercase, sorted.
- Produces: `replaceScripts(text: string): { text: string, hebrew: number, greek: number }` (used by `htmlToText`, exported for tests).

- [ ] **Step 1: Write the failing tests** (`node:test`, `assert/strict`, style of `scripts/bible-db/rows.test.mjs`)

```js
test("paragraphs are separated by a blank line", () =>
  assert.equal(htmlToText("<p>Un.</p><p>Deux.</p>").text, "Un.\n\nDeux."));
test("list items keep their numbers apart", () =>
  assert.equal(htmlToText("<ul><li>1.1 à 2.4</li><li>2. Celle</li></ul>").text, "- 1.1 à 2.4\n- 2. Celle"));
test("br is a line break", () => assert.equal(htmlToText("<p>a<br>b</p>").text, "a\nb"));
test("links become their text", () =>
  assert.equal(htmlToText('<p>voir <a href="/bible/lsg/john/1/1-3">Jn 1.1–3</a>.</p>').text, "voir Jn 1.1–3."));
test("emphasis becomes Markdown with spaces moved outside", () =>
  assert.equal(htmlToText("<p><b>la terre - </b>suite <em>Elohim</em></p>").text, "**la terre -** suite *Elohim*"));
test("empty emphasis disappears", () => assert.equal(htmlToText("<p>a<strong> </strong>b</p>").text, "a b"));
test("entities, nbsp and React comments", () =>
  assert.equal(htmlToText("<p>l&apos;Être&nbsp;: &quot;x&quot;<!-- --> 2</p>").text, "l'Être : \"x\" 2"));
test("Hebrew run with spaces is one placeholder", () => {
  const r = htmlToText("<p><b>terre - </b>הארץ ואת השמים את אלהים ברא בראשית Bereshith bara</p>");
  assert.equal(r.text, "**terre -** [Hebrew] Bereshith bara");
  assert.equal(r.hebrew, 1);
});
test("Greek letters on their own", () =>
  assert.equal(htmlToText("<p>comme α alpha et ω omega</p>").text, "comme [Greek] alpha et [Greek] omega"));
test("punctuation inside a Greek run stays in the run", () => {
  const r = htmlToText("<p>Κ.αι ειδεν ὁ Θεος ὁτι καλον - Et Dieu vit</p>");
  assert.equal(r.text, "[Greek] - Et Dieu vit");
  assert.equal(r.greek, 1);
});
test("Hebrew next to Greek gives two placeholders", () =>
  assert.equal(replaceScripts("אלהים θεος").text, "[Hebrew] [Greek]"));
test("unknown tags are reported and their text kept", () => {
  const r = htmlToText("<p>a <sup>1</sup></p>");
  assert.equal(r.text, "a 1");
  assert.deepEqual(r.unknownTags, ["sup"]);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `node --test scripts/corpus/html-to-text.test.mjs`
Expected: FAIL, cannot find module `./html-to-text.mjs`.

- [ ] **Step 3: Implement `htmlToText` and `replaceScripts` in `scripts/corpus/html-to-text.mjs`**

Tokenize with one regex over tags/text. Block tags (`p`, `li`, `div`) close a paragraph; `li` paragraphs start with `- ` and consecutive `li` lines are joined by `\n` (not a blank line); `br` emits `\n`. Track open emphasis and emit markers on close after trimming edge spaces inward. Decode entities (`&amp; &lt; &gt; &quot; &apos; &#NN; &#xNN; &nbsp;`), collapse spaces within lines, trim lines, NFC-normalize, then `replaceScripts`. A script run: a regex that starts and ends on a letter of the script and may contain that script's letters, combining marks, spaces and punctuation `.,;:·'’-` between them, e.g. for Greek `/[Ͱ-Ͽἀ-῿](?:[Ͱ-Ͽἀ-῿\s.,;:·'’-]*[Ͱ-Ͽἀ-῿])?/gu`. A trailing ` -` after the last Greek letter is outside the run (test "punctuation inside a Greek run").

- [ ] **Step 4: Run the tests**

Run: `node --test scripts/corpus/html-to-text.test.mjs`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/corpus/html-to-text.mjs scripts/corpus/html-to-text.test.mjs
git commit -m "feat(corpus): convert commentary HTML to Markdown text with script placeholders"
```

### Task 2: Page → metadata and sections

**Files:**
- Create: `scripts/corpus/page.mjs`
- Test: `scripts/corpus/page.test.mjs`

**Interfaces:**
- Produces: `parsePage(html: string): { title: string, author: string, rights: string, sections: Section[] }` where `Section = { start: number, end: number, heading: string, html: string }`, in page order. `start = end = 0` for the introduction.
  - `title`: first `<span>` inside `<article>`'s `<h1>`. `author`: the `<p>` right after `</h1>` in the article header. `rights`: text of the article's last `<p>` after the final ` — ` and `. ` (e.g. `Domaine public`, `ThéoTeX · tous droits réservés`); strip `<!-- -->`.
  - Each `<section id="v<start>-<end>" …>`: `heading` = `<h2>` text, `html` = inner HTML of `<div class="commentary-section …">`.
  - No `<article>` → throw `Error("no <article> in page")`. Article with no sections → `sections: []`.
- Produces: `rangeKey(book: string, chapter: number, start: number, end: number): string` → `GEN.1.1`, `GEN.1.1-31`, `GEN.intro` (start 0).

- [ ] **Step 1: Write the failing tests** with a trimmed inline fixture copied from the real Tyndale page markup (header, two sections `v1-31` and `v1-1`, footer `<p class="resource-muted mt-10 text-xs">Tyndale Open Study Notes<!-- --> — <!-- -->Tyndale House Publishers<!-- -->. <!-- -->© Mission Mutual / Tyndale House Publishers · CC BY-SA 4.0</p>`):

```js
test("reads metadata", () => assert.deepEqual(
  (({ title, author, rights }) => ({ title, author, rights }))(parsePage(fixture)),
  { title: "Tyndale Open Study Notes", author: "Tyndale House Publishers",
    rights: "© Mission Mutual / Tyndale House Publishers · CC BY-SA 4.0" }));
test("reads sections in page order", () => assert.deepEqual(
  parsePage(fixture).sections.map(({ start, end, heading }) => [start, end, heading]),
  [[1, 31, "Genèse 1:1-31"], [1, 1, "Genèse 1:1"]]));
test("section html is the commentary div's content", () =>
  assert.match(parsePage(fixture).sections[1].html, /^<p>Cette première phrase/));
test("an introduction section is verse 0", () =>
  assert.deepEqual(parsePage(introFixture).sections[0].start, 0));
test("an article without sections", () => assert.deepEqual(parsePage(emptyFixture).sections, []));
test("a page without article throws", () => assert.throws(() => parsePage("<html></html>"), /no <article>/));
test("range keys", () => {
  assert.equal(rangeKey("GEN", 1, 1, 1), "GEN.1.1");
  assert.equal(rangeKey("GEN", 1, 1, 31), "GEN.1.1-31");
  assert.equal(rangeKey("GEN", 1, 0, 0), "GEN.intro");
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `node --test scripts/corpus/page.test.mjs` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement `parsePage` and `rangeKey` in `scripts/corpus/page.mjs`**

Slice the article (`<article` … `</article>`), then split on `<section id="v`. Section bodies nest only `div`s from the commentary div outward, so take the commentary div content up to the section's closing `</div></section>`. Metadata text goes through `htmlToText(...).text` from Task 1 for entity decoding.

- [ ] **Step 4: Run the tests** — `node --test scripts/corpus/page.test.mjs` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/corpus/page.mjs scripts/corpus/page.test.mjs
git commit -m "feat(corpus): parse bible-strong commentary pages into sections"
```

### Task 3: Chapter files and the book index

**Files:**
- Create: `scripts/corpus/chapter-file.mjs`
- Test: `scripts/corpus/chapter-file.test.mjs`

**Interfaces:**
- Consumes: `rangeKey` (Task 2).
- Produces: `renderChapter(meta: { source, title, author, rights, book, chapter, url }, sections: { key: string, heading: string, text: string }[]): string` — front matter keys in the spec's order (`source title author rights book chapter url`), a blank line, then per section `## <key> — <heading>`, blank line, text, blank line; file ends with exactly one `\n`.
- Produces: `readSections(markdown: string): { key: string, lines: [number, number], chars: number }[]` — a heading is only a line matching `/^## ([A-Z0-9]{3}\.(?:intro|\d+\.\d+(?:-\d+)?)) — /`; `lines[1]` is the last non-blank line before the next heading or end of file; `chars` is the length of those lines joined with `\n`.
- Produces: `buildIndex(book: string, files: { source: string, file: string, markdown: string }[], sourceOrder: string[]): Index` — `Index = { book, intro: Entry[], verses: Record<string, Entry[]> }`; verse entries `{ source, range, file, lines, chars }`, intro entries without `range`. A range entry is listed under every verse key `BOOK.chapter.v` it covers. `verses` keys in chapter then verse order; entries sorted by `sourceOrder`, then chapter file, then line.

- [ ] **Step 1: Write the failing tests**

```js
const meta = { source: "acbc", title: "Adam Clarke Bible Commentary", author: "Adam Clarke",
  rights: "Domaine public", book: "GEN", chapter: 1, url: "https://bible-strong.app/commentary/fr/acbc/gen/1" };
const md = renderChapter(meta, [
  { key: "GEN.1.1-2", heading: "Genèse 1:1-2", text: "Un.\n\nDeux." },
  { key: "GEN.1.2", heading: "Genèse 1:2", text: "## pas un titre\n2. Celle" },
]);

test("front matter then sections", () => {
  assert.match(md, /^---\nsource: acbc\ntitle: Adam Clarke Bible Commentary\n/);
  assert.match(md, /\n## GEN\.1\.1-2 — Genèse 1:1-2\n\nUn\.\n\nDeux\.\n\n## GEN\.1\.2/);
  assert.ok(md.endsWith("2. Celle\n"));
});
test("readSections gives exact line ranges", () => {
  const s = readSections(md);
  assert.deepEqual(s.map((x) => x.key), ["GEN.1.1-2", "GEN.1.2"]);
  const lines = md.split("\n");
  assert.equal(lines[s[0].lines[0] - 1], "## GEN.1.1-2 — Genèse 1:1-2");
  assert.equal(lines[s[0].lines[1] - 1], "Deux.");
  assert.equal(lines[s[1].lines[1] - 1], "2. Celle");
});
test("text that looks like a heading is not a section", () => assert.equal(readSections(md).length, 2));
test("a range is listed under each verse, sources in order", () => {
  const other = renderChapter({ ...meta, source: "aquifer-fr" }, [{ key: "GEN.1.2", heading: "Genèse 1:2", text: "T." }]);
  const index = buildIndex("GEN", [
    { source: "acbc", file: "commentary/acbc/GEN/001.md", markdown: md },
    { source: "aquifer-fr", file: "commentary/aquifer-fr/GEN/001.md", markdown: other },
  ], ["aquifer-fr", "acbc"]);
  assert.deepEqual(Object.keys(index.verses), ["GEN.1.1", "GEN.1.2"]);
  assert.deepEqual(index.verses["GEN.1.2"].map((e) => [e.source, e.range]),
    [["aquifer-fr", "GEN.1.2"], ["acbc", "GEN.1.1-2"], ["acbc", "GEN.1.2"]]);
});
test("intro goes to intro", () => {
  const intro = renderChapter(meta, [{ key: "GEN.intro", heading: "Introduction", text: "I." }]);
  const index = buildIndex("GEN", [{ source: "acbc", file: "f.md", markdown: intro }], ["acbc"]);
  assert.equal(index.intro.length, 1);
  assert.equal("range" in index.intro[0], false);
  assert.deepEqual(index.verses, {});
});
test("verse keys sort numerically across chapters", () => {
  const ch10 = renderChapter({ ...meta, chapter: 10 }, [{ key: "GEN.10.2", heading: "x", text: "t" }]);
  const ch2 = renderChapter({ ...meta, chapter: 2 }, [{ key: "GEN.2.10", heading: "x", text: "t" }, { key: "GEN.2.9", heading: "x", text: "t" }]);
  const index = buildIndex("GEN", [{ source: "acbc", file: "a", markdown: ch10 }, { source: "acbc", file: "b", markdown: ch2 }], ["acbc"]);
  assert.deepEqual(Object.keys(index.verses), ["GEN.2.9", "GEN.2.10", "GEN.10.2"]);
});
```

- [ ] **Step 2: Run them to see them fail** — `node --test scripts/corpus/chapter-file.test.mjs` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement `renderChapter`, `readSections`, `buildIndex` in `scripts/corpus/chapter-file.mjs`**

Front-matter values are written raw (none of the three sources' values need YAML quoting; quote with JSON.stringify if a value contains `:` followed by a space or starts with a quote character).

- [ ] **Step 4: Run the tests** — `node --test scripts/corpus/chapter-file.test.mjs` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/corpus/chapter-file.mjs scripts/corpus/chapter-file.test.mjs
git commit -m "feat(corpus): render chapter files and build the verse index"
```

### Task 4: The build script, Genesis 1, docs

**Files:**
- Create: `scripts/build-corpus.mjs`, `data/corpus/sources.json`, `data/corpus/commentary/{aquifer-fr,acbc,bible-annotee}/GEN/001.md`, `data/corpus/index/GEN.json`
- Modify: `package.json` (scripts: add `"build:corpus": "node scripts/build-corpus.mjs"` after `build:aelf`), `docs/README.md` (one map row for `data/corpus/` + `scripts/build-corpus.mjs` + `scripts/corpus/`, next to the AELF row; set the spec's status line to `approved 2026-12-02 · built <date>` only once it runs)

**Interfaces:**
- Consumes: `htmlToText` (Task 1), `parsePage`, `rangeKey` (Task 2), `renderChapter`, `buildIndex` (Task 3).

- [ ] **Step 1: Write `scripts/build-corpus.mjs`**

Header comment documents usage and every rule of the spec, like `build-aelf.mjs`. CLI: `--book GEN` (default `GEN`), `--chapters 1-50` or `3` (default `1`), `--sources a,b` (default every id in `sources.json`), `--refresh`. Unknown flag or source id → print usage, exit 1.
Per source and chapter: read the cache file, or fetch (respecting `DELAY_MS` between network requests, User-Agent from Global Constraints) and write it to the cache. HTTP 404 → report `skip <source> <BOOK> <chapter>: 404` and continue; other non-2xx or network error → throw. Parse; zero sections → report and write nothing. Check every section: `start === 0 && end === 0`, or `1 <= start <= end <= verseCount` where `verseCount` is the highest `verse` in `data/jnd.json` for that book and chapter; otherwise throw naming source, chapter and section. Convert each section with `htmlToText`; write `renderChapter(...)` to `data/corpus/commentary/<source>/<BOOK>/<NNN>.md`.
`sources.json`: if a source's entry is missing, add it with the page's title, author, rights, `language: "fr"` and the URL pattern; if present and the page's title, author or rights differ, print a warning with both values and keep the file's value.
Index: read every `.md` under `data/corpus/commentary/*/<BOOK>/`, `buildIndex(book, files, sourceIdsInSourcesJsonOrder)`, write `data/corpus/index/<BOOK>.json` with `JSON.stringify(index, null, 2) + "\n"`. Then check every entry: line `lines[0]` of its file starts with `## `; throw if not.
Report per source: sections written, `[Hebrew]` and `[Greek]` counts, unknown tags.

- [ ] **Step 2: Seed `data/corpus/sources.json`** with the three ids in the Global Constraints order, each `{ id, title, author, language: "fr", rights, url }` using the values in the spec's Sources table.

- [ ] **Step 3: Run it for Genesis 1**

Run: `npm run build:corpus`
Expected: three chapter files and `GEN.json` written; report shows Tyndale 19, Clarke 19, Neuchâtel 29 sections; Clarke has non-zero `[Hebrew]` and `[Greek]`, the other two zero; no unknown tags (or a short list to review).

- [ ] **Step 4: Check the output by hand**

Run: `for f in data/corpus/commentary/*/GEN/001.md; do node -e 'const t=require("fs").readFileSync(process.argv[1],"utf8");console.log(process.argv[1],(t.match(/[֐-׿יִ-ﭏͰ-Ͽἀ-῿]/gu)||[]).length)' "$f"; done` — Expected: `0` for each file.
Run: `grep -n 'href\|https\?://bible-strong' data/corpus/commentary/*/GEN/001.md | grep -v '^.*:[0-9]*:url:'` — Expected: no output.
Run: `node -e 'const i=require("./data/corpus/index/GEN.json");console.log(i.intro.length,Object.keys(i.verses).length,i.verses["GEN.1.1"].map(e=>e.source+" "+e.range).join(" | "))'` — Expected: `1 31` then the GEN.1.1 entries from all three sources, including `aquifer-fr GEN.1.1-31`.
Read `data/corpus/commentary/acbc/GEN/001.md` lines given by the index for `GEN.1.1`: opens with `## GEN.1.1 — Genèse 1:1` and `**Au commencement, Dieu créa les cieux et la terre -** [Hebrew] Bereshith bara Elohim`.
Read the Neuchâtel intro: the numbered periods are on separate lines (no `2.42.`).

- [ ] **Step 5: Rerun from the cache** — `npm run build:corpus` then `git status --short data/corpus` — Expected: no network requests reported, no file changed since Step 3.

- [ ] **Step 6: Lint, typecheck, tests**

Run: `npx expo lint && npx tsc --noEmit && npm test` — Expected: all pass.

- [ ] **Step 7: Docs** — add the `docs/README.md` row described under Files; set the spec's front matter `updated` if anything in it changed during the build.

- [ ] **Step 8: Commit**

```bash
git add scripts/build-corpus.mjs package.json data/corpus docs/README.md docs/superpowers/specs/2026-12-02-commentary-corpus-design.md docs/superpowers/plans/2026-12-02-commentary-corpus.md
git commit -m "feat(corpus): scrape Genesis 1 commentaries into data/corpus with a verse index"
```
