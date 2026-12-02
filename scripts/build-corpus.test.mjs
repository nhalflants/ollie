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

test("a failure partway still indexes the chapters already written", () => {
  writeSources(["one", "two"]);
  cachePage("one", 1, [[1, 1]]);
  cachePage("two", 1, [[40, 40]]); // Genesis 1 has 31 verses
  const run = build();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /v40-40 lies outside the chapter/);
  assert.deepEqual(index().verses["GEN.1.1"].map((e) => e.source), ["one"]);
});
