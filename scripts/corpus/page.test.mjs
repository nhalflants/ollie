import assert from "node:assert/strict";
import { test } from "node:test";

import { parsePage, rangeKey } from "./page.mjs";

// Trimmed from https://bible-strong.app/commentary/fr/aquifer-fr/gen/1 (2026-12-02).
const header = (title, author) =>
  `<html><body><main><article lang="fr"><header><h1><span class="resource-muted block text-sm">${title}</span>` +
  `<span class="mt-3 block font-serif">Genèse 1</span></h1><p class="resource-muted mt-3 text-sm">${author}</p>` +
  `<a class="resource-link" href="/bible/lsg/gen/1">Lire Genèse 1 dans la Bible</a></header>` +
  `<nav class="mt-8" aria-label="Versets commentés"><ul class="flex"><li><a class="resource-chip" href="#v1-31">1-31</a></li></ul></nav>`;
const section = (id, heading, body) =>
  `<section id="v${id}" class="commentary-range mt-12"><h2 class="mb-4 text-xl font-semibold">${heading}</h2>` +
  `<div class="commentary-section resource-prose">${body}</div></section>`;
const footer = (title, author, rights) =>
  `<nav class="mt-10 flex" aria-label="Chapitres précédent et suivant"><span></span>` +
  `<a class="resource-link" rel="next" href="/commentary/fr/aquifer-fr/gen/2">Genèse<!-- --> <!-- -->2<!-- --> →</a></nav>` +
  `<p class="resource-muted mt-10 text-xs">${title}<!-- --> — <!-- -->${author}<!-- -->. <!-- -->${rights}</p></article>` +
  `<div><aside class="resource-invite"><h2>Les commentaires à côté du texte</h2></aside></div></main></body></html>`;

const TITLE = "Tyndale Open Study Notes";
const AUTHOR = "Tyndale House Publishers";
const RIGHTS = "© Mission Mutual / Tyndale House Publishers · CC BY-SA 4.0";

const fixture =
  header(TITLE, AUTHOR) +
  section("1-31", "Genèse 1:1-31", "<p>Ces versets introduisent le Pentateuque.</p>") +
  section("1-1", "Genèse 1:1", "<p>Cette première phrase résume tout le récit.</p><p>Suite.</p>") +
  footer(TITLE, AUTHOR, RIGHTS);

const introFixture =
  header("Bible Annotée de Neuchâtel", "Collectif Bonnet, Bovet, Godet et collaborateurs") +
  section("0-0", "Introduction", "<p><strong>Contenu et division.</strong></p>") +
  footer("Bible Annotée de Neuchâtel", "Collectif Bonnet, Bovet, Godet et collaborateurs", "ThéoTeX · tous droits réservés");

const emptyFixture = header(TITLE, AUTHOR) + footer(TITLE, AUTHOR, RIGHTS);

test("reads metadata", () => {
  const { title, author, rights } = parsePage(fixture);
  assert.deepEqual({ title, author, rights }, { title: TITLE, author: AUTHOR, rights: RIGHTS });
});

test("reads rights when the author ends a sentence", () =>
  assert.equal(parsePage(introFixture).rights, "ThéoTeX · tous droits réservés"));

test("reads sections in page order", () =>
  assert.deepEqual(
    parsePage(fixture).sections.map(({ start, end, heading }) => [start, end, heading]),
    [[1, 31, "Genèse 1:1-31"], [1, 1, "Genèse 1:1"]],
  ));

test("section html is the commentary div's content", () =>
  assert.equal(parsePage(fixture).sections[1].html, "<p>Cette première phrase résume tout le récit.</p><p>Suite.</p>"));

test("an introduction section is verse 0", () => {
  const [intro] = parsePage(introFixture).sections;
  assert.deepEqual([intro.start, intro.end, intro.heading], [0, 0, "Introduction"]);
});

test("an article without sections", () => assert.deepEqual(parsePage(emptyFixture).sections, []));

test("a page without article throws", () => assert.throws(() => parsePage("<html></html>"), /no <article>/));

test("range keys", () => {
  assert.equal(rangeKey("GEN", 1, 1, 1), "GEN.1.1");
  assert.equal(rangeKey("GEN", 1, 1, 31), "GEN.1.1-31");
  assert.equal(rangeKey("GEN", 1, 0, 0), "GEN.intro");
});
