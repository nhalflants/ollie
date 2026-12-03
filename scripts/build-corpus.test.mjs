// Runs scripts/build-corpus.mjs in a temporary copy of the repository layout, with pages already in
// the cache, so no network request is made.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
let root;

const source = (id) => ({
  id, title: `Titre ${id}`, author: `Auteur ${id}`, language: "fr", rights: "Domaine public",
  url: `https://bible-strong.app/commentary/fr/${id}/{book}/{chapter}`,
});
const pageHtml = (id, sections) =>
  `<html><body><article lang="fr"><header><h1><span>Titre ${id}</span><span>Genèse 1</span></h1>` +
  `<p>Auteur ${id}</p></header>` +
  sections.map(([s, e]) => `<section id="v${s}-${e}"><h2>Genèse 1:${s}-${e}</h2>` +
    `<div class="commentary-section resource-prose"><p>Note ${s}-${e}.</p></div></section>`).join("") +
  `<p>Titre ${id} — Auteur ${id}. Domaine public</p></article></body></html>`;

const writeSources = (ids) => {
  mkdirSync(join(root, "data/corpus"), { recursive: true });
  writeFileSync(join(root, "data/corpus/sources.json"), JSON.stringify(ids.map(source)));
};
const cachePage = (id, chapter, sections) => {
  const file = join(root, `.cache/bible-strong/${id}/gen/${chapter}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, pageHtml(id, sections));
};
const build = (...args) => spawnSync(process.execPath, [join(root, "scripts/build-corpus.mjs"), ...args], { encoding: "utf8" });
const index = () => JSON.parse(readFileSync(join(root, "data/corpus/index/GEN.json"), "utf8"));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "corpus-"));
  cpSync(join(repo, "scripts/build-corpus.mjs"), join(root, "scripts/build-corpus.mjs"));
  cpSync(join(repo, "scripts/corpus"), join(root, "scripts/corpus"), { recursive: true });
  mkdirSync(join(root, "data"));
  symlinkSync(join(repo, "data/jnd.json"), join(root, "data/jnd.json"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test("builds chapter files and the index from cached pages", () => {
  writeSources(["one"]);
  cachePage("one", 1, [[1, 2]]);
  const run = build();
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(Object.keys(index().verses), ["GEN.1.1", "GEN.1.2"]);
  assert.match(run.stdout, /0 network request/);
});

test("a missing sources.json fails and leaves the index alone", () => {
  mkdirSync(join(root, "data/corpus/index"), { recursive: true });
  writeFileSync(join(root, "data/corpus/index/GEN.json"), "kept");
  const run = build();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /sources\.json/);
  assert.equal(readFileSync(join(root, "data/corpus/index/GEN.json"), "utf8"), "kept");
});

test("an empty sources.json fails", () => {
  writeSources([]);
  const run = build();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /sources\.json/);
});

test("a chapter the book lacks fails before any page is read", () => {
  writeSources(["one"]);
  cachePage("one", 50, [[1, 1]]);
  const run = build("--chapters", "50-51");
  assert.equal(run.status, 1);
  assert.match(run.stderr, /GEN has no chapter 51/);
  assert.equal(existsSync(join(root, "data/corpus/commentary")), false);
});

test("a section the site files from verse 0 to 3 is read as verses 1 to 3, and merged with the 1-3 one", () => {
  writeSources(["one"]);
  cachePage("one", 1, [[0, 3], [1, 3]]);
  const run = build();
  assert.equal(run.status, 0, run.stderr);
  const chapter = readFileSync(join(root, "data/corpus/commentary/one/GEN/001.md"), "utf8");
  assert.equal(chapter.match(/^## /gm).length, 1);
  assert.match(chapter, /^## GEN\.1\.1-3 — /m);
  // Both notes are kept, in page order, under the one heading.
  assert.match(chapter, /Note 0-3\.\n\nNote 1-3\./);
  const verses = index().verses;
  assert.deepEqual(Object.keys(verses), ["GEN.1.1", "GEN.1.2", "GEN.1.3"]);
  assert.deepEqual(verses["GEN.1.2"].map((e) => e.range), ["GEN.1.1-3"]);
});

test("verse 0 alone is still the book introduction", () => {
  writeSources(["one"]);
  cachePage("one", 1, [[0, 0], [1, 1]]);
  const run = build();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(index().intro.length, 1);
  assert.deepEqual(Object.keys(index().verses), ["GEN.1.1"]);
});

test("overlapping ranges are all kept and each verse lists every section that covers it", () => {
  writeSources(["one"]);
  cachePage("one", 1, [[18, 23], [18, 18], [19, 20]]);
  const run = build();
  assert.equal(run.status, 0, run.stderr);
  const range = (verse) => index().verses[`GEN.1.${verse}`].map((e) => e.range);
  assert.deepEqual(range(18), ["GEN.1.18-23", "GEN.1.18"]);
  assert.deepEqual(range(19), ["GEN.1.18-23", "GEN.1.19-20"]);
  assert.deepEqual(range(21), ["GEN.1.18-23"]);
});

test("a failure partway still indexes the chapters already written", () => {
  writeSources(["one", "two"]);
  cachePage("one", 1, [[1, 1]]);
  cachePage("two", 1, [[40, 40]]); // Genesis 1 has 31 verses
  const run = build();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /v40-40 lies outside the chapter/);
  assert.deepEqual(index().verses["GEN.1.1"].map((e) => e.source), ["one"]);
});
