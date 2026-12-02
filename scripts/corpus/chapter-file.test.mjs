import assert from "node:assert/strict";
import { test } from "node:test";

import { buildIndex, readSections, renderChapter } from "./chapter-file.mjs";

const meta = {
  source: "acbc", title: "Adam Clarke Bible Commentary", author: "Adam Clarke", rights: "Domaine public",
  book: "GEN", chapter: 1, url: "https://bible-strong.app/commentary/fr/acbc/gen/1",
};
const md = renderChapter(meta, [
  { key: "GEN.1.1-2", heading: "Genèse 1:1-2", text: "Un.\n\nDeux." },
  { key: "GEN.1.2", heading: "Genèse 1:2", text: "## pas un titre\n2. Celle" },
]);

test("front matter then sections", () => {
  assert.match(md, /^---\nsource: acbc\ntitle: Adam Clarke Bible Commentary\nauthor: Adam Clarke\nrights: Domaine public\nbook: GEN\nchapter: 1\nurl: https:\/\/bible-strong\.app\/commentary\/fr\/acbc\/gen\/1\n---\n\n## /);
  assert.match(md, /\n## GEN\.1\.1-2 — Genèse 1:1-2\n\nUn\.\n\nDeux\.\n\n## GEN\.1\.2 — Genèse 1:2\n/);
  assert.ok(md.endsWith("2. Celle\n"));
  assert.ok(!md.endsWith("\n\n"));
});

test("a front-matter value with a colon and space is quoted", () =>
  assert.match(renderChapter({ ...meta, rights: "Droits : réservés" }, []), /\nrights: "Droits : réservés"\n/));

test("readSections gives exact line ranges", () => {
  const sections = readSections(md);
  assert.deepEqual(sections.map((s) => s.key), ["GEN.1.1-2", "GEN.1.2"]);
  const lines = md.split("\n");
  assert.equal(lines[sections[0].lines[0] - 1], "## GEN.1.1-2 — Genèse 1:1-2");
  assert.equal(lines[sections[0].lines[1] - 1], "Deux.");
  assert.equal(lines[sections[1].lines[1] - 1], "2. Celle");
  assert.equal(sections[0].chars, "## GEN.1.1-2 — Genèse 1:1-2\n\nUn.\n\nDeux.".length);
});

test("text that looks like a heading is not a section", () => assert.equal(readSections(md).length, 2));

test("a range is listed under each verse, sources in order", () => {
  const other = renderChapter({ ...meta, source: "aquifer-fr" }, [{ key: "GEN.1.2", heading: "Genèse 1:2", text: "T." }]);
  const index = buildIndex("GEN", [
    { source: "acbc", file: "commentary/acbc/GEN/001.md", markdown: md },
    { source: "aquifer-fr", file: "commentary/aquifer-fr/GEN/001.md", markdown: other },
  ], ["aquifer-fr", "acbc"]);
  assert.equal(index.book, "GEN");
  assert.deepEqual(Object.keys(index.verses), ["GEN.1.1", "GEN.1.2"]);
  assert.deepEqual(
    index.verses["GEN.1.2"].map((e) => [e.source, e.range]),
    [["aquifer-fr", "GEN.1.2"], ["acbc", "GEN.1.1-2"], ["acbc", "GEN.1.2"]],
  );
  assert.deepEqual(Object.keys(index.verses["GEN.1.1"][0]), ["source", "range", "file", "lines", "chars"]);
  assert.equal(index.verses["GEN.1.1"][0].file, "commentary/acbc/GEN/001.md");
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
  const ch2 = renderChapter({ ...meta, chapter: 2 }, [
    { key: "GEN.2.10", heading: "x", text: "t" },
    { key: "GEN.2.9", heading: "x", text: "t" },
  ]);
  const index = buildIndex("GEN", [
    { source: "acbc", file: "a", markdown: ch10 },
    { source: "acbc", file: "b", markdown: ch2 },
  ], ["acbc"]);
  assert.deepEqual(Object.keys(index.verses), ["GEN.2.9", "GEN.2.10", "GEN.10.2"]);
});
