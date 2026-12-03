---
title: Commentary corpus for verse analysis (design)
status: approved 2026-12-02 · built 2026-12-02 (Genesis 1)
updated: 2026-12-02
read-when: Before scraping a commentary, adding a source or a book to data/corpus/, or changing how an agent finds commentary for a verse.
related:
  - prompts/biblical_researcher.md # the agent that reads this corpus
  - scripts/build-aelf.mjs # the scraper this one follows (cache, politeness, header docs)
  - docs/superpowers/specs/2026-12-02-bible-database-design.md # verse keys (GEN.1.1)
---

# Commentary corpus for verse analysis

From the 2026-12-02 discussion. A corpus of public commentaries, verse by verse, that an AI agent
(the biblical researcher in `prompts/biblical_researcher.md`) reads to analyse a verse. The agent
looks a verse up in an index and opens only the sections about that verse, so its context holds
the commentary it needs and nothing else.

## Intent

- Build a foundation of commentary for every verse, from several authors and traditions.
- Start with a proof of concept: Genesis 1 from three sources. Then all 50 chapters of Genesis.
- Make every passage findable by verse key without reading whole chapters.

## Goals

- One Markdown file per source and chapter, one section per commented verse range.
- One index per book that maps each verse key to the sections that comment on it, with the exact
  line range to read.
- Plain French text with paragraph breaks kept. Nothing an agent could misread.

## Non-goals

- Parsing cross-references. Links become their visible text.
- Following linked pages (Bible text, lexicon, dictionary).
- Keeping Hebrew or Greek script. See Hebrew and Greek below.
- Putting the corpus in the app or in `bible.db`. The agent reads the files in this repository.
- Search or embeddings. The index is enough for lookup by verse.

## Anti-goals

- Broken or reversed original-language text reaching the agent, which would then cite it as fact.
- An agent reading a whole chapter of Clarke (about 15k tokens) to answer about one verse.
- Load on the site beyond what its robots.txt asks.

## Sources

All from bible-strong.app, French, one page per chapter:
`https://bible-strong.app/commentary/fr/<source>/<book>/<chapter>` (book in lowercase, `gen`).

| id | Title | Author | Rights (as the site states them) |
|---|---|---|---|
| `aquifer-fr` | Tyndale Open Study Notes | Tyndale House Publishers | © Mission Mutual / Tyndale House Publishers · CC BY-SA 4.0 |
| `acbc` | Adam Clarke Bible Commentary | Adam Clarke | Domaine public |
| `bible-annotee` | Bible Annotée de Neuchâtel | Collectif Bonnet, Bovet, Godet et collaborateurs | ThéoTeX · tous droits réservés |

The rights matter only if something built from the corpus is published: CC BY-SA requires credit
and the same licence for derived work, and the Neuchâtel text needs ThéoTeX's permission. Reading
and studying them is fine. `sources.json` records each source's rights so the agent can cite them.

## What the pages contain (observed on Genesis 1)

- Server-rendered HTML; no browser needed. The commentary is in `<article>`: a header (title,
  author), a nav of verse chips, then one `<section id="v<start>-<end>">` per commented range with
  an `<h2>` ("Genèse 1:1-31") and a `<div class="commentary-section">` holding `<p>`, `<ul>/<li>`,
  `<br>`, `<a>`, `<em>`/`<i>`, `<strong>`/`<b>`. The footer line holds the rights.
- Ranges overlap: Tyndale has 1:1–31 and 1:1; Neuchâtel has 1:1–2 and 1:2.
- Neuchâtel opens with a book introduction as `v0-0` ("Introduction").
- A section can start at verse 0 without being an introduction: Tyndale's Genesis 2 has `v0-3` and
  `v1-3`, both headed "Genèse 2:1-3". The build reads `v0-N` (N > 0) as `v1-N`, then merges sections
  that end up on the same range (below).
- Sections on Genesis 1: Tyndale 19, Clarke 19, Neuchâtel 29.
- Adam Clarke quotes Hebrew and Greek in Unicode. The Hebrew is stored with its word order reversed
  (Gen 1:1 reads `הארץ ואת השמים את אלהים ברא בראשית`) and has no vowel points. The Greek has
  mostly no accents and conversion debris (`Κ.αι`, `Ιουδαιω.ν`, `τυχω νανηρ`); most of it is written
  as HTML named entities (`&Pi;&epsilon;&rho;&iota;`), the rest as Unicode letters. Tyndale and
  Neuchâtel only transliterate (*’elohim*, *Bereschit*).
- robots.txt allows `/commentary/`; ClaudeBot gets `Crawl-delay: 1`.

## Approaches

1. **Chosen: one dependency-free Node script reading the article markup.** Same shape as
   `scripts/build-aelf.mjs`. The markup uses a handful of tags, so a small converter covers it.
2. A DOM library (cheerio, linkedom) as a dev dependency. Sturdier against odd markup, but a new
   package for a few tags. Worth switching to if a source's markup turns out irregular.
3. Reading the hydration data the page embeds (`sections: [{ slug, startVerse, endVerse, html }]`).
   Cleaner fields, but it is the site's internal format, written as JavaScript rather than JSON,
   and can change without notice. The article markup is what the site shows readers.

## Design

### Files

```
scripts/build-corpus.mjs           the scraper and index builder
scripts/corpus/html-to-text.mjs    section HTML → Markdown text, placeholders (pure, tested)
scripts/corpus/html-to-text.test.mjs
data/corpus/sources.json           one entry per source
data/corpus/commentary/<source>/GEN/001.md
data/corpus/index/GEN.json
.cache/bible-strong/<source>/gen/1.html   raw pages (git-ignored, .cache/ already is)
```

Chapter numbers in file names have three digits (`001.md`, `050.md`) so they sort; Psalms needs
three. Book folders use the 3-letter codes of `data/jnd.json`.

### Usage

`npm run build:corpus -- [--book GEN] [--chapters 1-50] [--sources acbc,aquifer-fr] [--refresh]`

Defaults: `GEN`, chapter `1`, every source in `sources.json`. Pages come from the cache when
present; `--refresh` downloads them again. At most one request per second, with a plain
User-Agent naming no person. A page that answers 404 is skipped and reported (a source may not
comment on every chapter); any other error stops the run. A missing or empty `sources.json`, or a
chapter the book does not have, stops it before any page is read. When a run stops partway, the
index is still rebuilt from the chapter files on disk, so it never lists less than is there.

### `sources.json`

```json
[
  { "id": "acbc", "title": "Adam Clarke Bible Commentary", "author": "Adam Clarke",
    "language": "fr", "rights": "Domaine public",
    "url": "https://bible-strong.app/commentary/fr/acbc/{book}/{chapter}" }
]
```

Title, author and rights are copied from the page the first time and checked on every run; a
change is reported, not silently overwritten.

### Chapter file

```markdown
---
source: acbc
title: Adam Clarke Bible Commentary
author: Adam Clarke
rights: Domaine public
book: GEN
chapter: 1
url: https://bible-strong.app/commentary/fr/acbc/gen/1
---

## GEN.1.1 — Genèse 1:1

**Au commencement, Dieu créa les cieux et la terre -** [Hebrew] Bereshith bara Elohim eth hashshamayim veeth harets ; Dieu au commencement a créé les cieux et la terre.

De nombreuses tentatives ont été faites pour définir le terme Dieu…
```

- One `##` heading per section, in page order: the range key, an em dash, then the site's heading.
- Range keys: `GEN.1.1` for one verse, `GEN.1.1-31` for a range within the chapter. The book
  introduction (`v0-0`) is `## GEN.intro — Introduction`.
- Two notes on the same range (after `v0-N` is read as `v1-N`) are one section: the first heading,
  the bodies joined by a blank line, in page order. A key therefore appears once per chapter file.
- Ranges that are different but overlap (`2.18-23`, `2.18`, `2.19-20`) are never merged, split or
  trimmed: each stays its own section, so the index can give exact line locators.
- No date in the front matter, so a rerun on unchanged pages leaves the files unchanged.

### Text rules (`html-to-text.mjs`)

- `<p>` and `<li>` each become their own paragraph, separated by a blank line. List items start
  with `- `. `<br>` becomes a line break. This keeps numbered lists apart ("2.4" then "2. Celle…",
  not "2.42.").
- `<a>` becomes its visible text; the URL is dropped. The text stays as the site wrote it
  (`Jn 1.1–3`, `1.22–25`).
- `<em>`/`<i>` become `*…*`, `<strong>`/`<b>` become `**…**`. Bold inside bold is one run; two runs
  back to back are separated by a space (`**24.** **Que la terre…**`). Clarke and Neuchâtel use them to mark
  the words under discussion.
- HTML entities decoded, including the Greek letter entities (`&alpha;`, `&Omega;`, `&sigmaf;`), so
  entity-written Greek is replaced like the rest; an unknown named entity stays as written and is
  reported. `&nbsp;` becomes a plain space; runs of spaces collapse; text is
  NFC-normalized; React comment markers (`<!-- -->`) removed.
- Any other tag is dropped with its text kept, and reported once per run so new markup is noticed.

### Hebrew and Greek

Each unbroken run of Hebrew letters (U+0590–05FF, U+FB1D–FB4F) becomes `[Hebrew]`; each run of
Greek letters (U+0370–03FF, U+1F00–1FFF) becomes `[Greek]`. A run includes the spaces and
punctuation between letters of the same script, so a five-word quotation becomes one placeholder.
The transliteration Clarke usually gives next to it (`Bereshith bara Elohim`) is kept.
Examples: `α alpha et ω omega` → `[Greek] alpha et [Greek] omega`;
`le Ερεβος Erebus` → `le [Greek] Erebus`.

Why: the Hebrew word order is reversed and the Greek is damaged in ways that cannot be repaired
reliably. A placeholder tells the agent an original-language quotation was there without giving
it wrong text to cite. The agent gets original-language facts from a lexicon, not from this corpus.

### Index (`index/GEN.json`)

```json
{
  "book": "GEN",
  "intro": [
    { "source": "bible-annotee", "file": "commentary/bible-annotee/GEN/001.md", "lines": [9, 40], "chars": 6100 }
  ],
  "verses": {
    "GEN.1.1": [
      { "source": "aquifer-fr", "range": "GEN.1.1-31", "file": "commentary/aquifer-fr/GEN/001.md", "lines": [9, 12], "chars": 620 },
      { "source": "aquifer-fr", "range": "GEN.1.1", "file": "commentary/aquifer-fr/GEN/001.md", "lines": [13, 16], "chars": 1400 },
      { "source": "acbc", "range": "GEN.1.1", "file": "commentary/acbc/GEN/001.md", "lines": [9, 61], "chars": 5400 }
    ]
  }
}
```

- `file` is relative to `data/corpus/`. `lines` is 1-based and inclusive, from the `##` heading
  to the section's last line, so the agent reads it with an offset and a limit. `chars` lets it
  judge size before opening.
- A range section is listed under every verse it covers; `range` tells the agent whether it is a
  note on the verse or on a passage. Overlapping ranges nest from broad to narrow: in Genesis 2,
  verse 10 gets `4-25`, `8-14`, `10-14` and `10`, about 1.4k characters in all.
- Verses are in canonical order; within a verse, sources in `sources.json` order, then sections in
  page order.
- The index is rebuilt from every chapter file on disk for that book, not only those scraped in
  this run, so scraping chapter 2 later keeps chapter 1 in the index. The Markdown files are the
  source of truth; the index can always be regenerated from them.

### Checks

- `html-to-text.test.mjs` (Node's test runner, picked up by `npm test`): paragraphs and lists,
  links to text, emphasis, entities, the Hebrew and Greek placeholders including mixed lines.
- The build fails if a section's verse range lies outside the chapter, or if a chapter file's line
  ranges in the index do not start at a `##` heading.
- After a run it prints, per source, the sections written, the placeholders inserted and any
  unknown tags or entities, then the number of network requests made.

### Docs

The script header documents usage and every rule above, like `build-aelf.mjs`. `docs/README.md`
gets a row for `data/corpus/` and the script, and one for this spec.

## Left to the builder

- Exact command-line parsing and console output.
- How the converter tokenizes HTML, as long as the rules and tests hold.
- Whether `sources.json` is written by the script or by hand first; it must end up as above.
