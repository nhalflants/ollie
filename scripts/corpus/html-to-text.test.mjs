import assert from "node:assert/strict";
import { test } from "node:test";

import { htmlToText, replaceScripts } from "./html-to-text.mjs";

test("paragraphs are separated by a blank line", () =>
  assert.equal(htmlToText("<p>Un.</p><p>Deux.</p>").text, "Un.\n\nDeux."));

test("list items keep their numbers apart", () =>
  assert.equal(htmlToText("<ul><li>1.1 à 2.4</li><li>2. Celle</li></ul>").text, "- 1.1 à 2.4\n- 2. Celle"));

test("a list after a paragraph is separated by a blank line", () =>
  assert.equal(htmlToText("<p>Avant :</p><ul><li>un</li></ul><p>Après.</p>").text, "Avant :\n\n- un\n\nAprès."));

test("br is a line break", () => assert.equal(htmlToText("<p>a<br>b</p>").text, "a\nb"));

test("links become their text", () =>
  assert.equal(htmlToText('<p>voir <a href="/bible/lsg/john/1/1-3">Jn 1.1–3</a>.</p>').text, "voir Jn 1.1–3."));

test("emphasis becomes Markdown with spaces moved outside", () =>
  assert.equal(htmlToText("<p><b>la terre - </b>suite <em>Elohim</em></p>").text, "**la terre -** suite *Elohim*"));

test("back-to-back bold runs stay separate words", () =>
  assert.equal(
    htmlToText("<p><strong>24.</strong><strong>Que la terre fasse sortir.</strong> Cette</p>").text,
    "**24.** **Que la terre fasse sortir.** Cette",
  ));

test("bold inside bold is one run", () =>
  assert.equal(htmlToText("<p><strong>Il les <strong>créa</strong></strong>, et non</p>").text, "**Il les créa**, et non"));

test("italic inside italic of another tag is one run", () =>
  assert.equal(htmlToText("<p><em>a <i>b</i> c</em></p>").text, "*a b c*"));

test("an entity left after decoding is reported", () => {
  const r = htmlToText("<p>&amp;alpha; x</p>");
  assert.equal(r.text, "&alpha; x");
  assert.deepEqual(r.unknownEntities, ["alpha"]);
});

test("empty emphasis disappears", () => assert.equal(htmlToText("<p>a<strong> </strong>b</p>").text, "a b"));

test("entities, nbsp and React comments", () =>
  assert.equal(htmlToText("<p>l&apos;Être&nbsp;: &quot;x&quot;<!-- --> 2</p>").text, "l'Être : \"x\" 2"));

test("numeric entities", () => assert.equal(htmlToText("<p>&#233;t&#xE9; &amp; &lt;b&gt;</p>").text, "été & <b>"));

test("Greek written as named entities is decoded, then replaced", () => {
  const r = htmlToText("<p>du &sigma;&tau;&epsilon;&rho;&epsilon;&omega;&mu;&alpha; des Septante, le &Epsilon;&rho;&epsilon;&beta;&omicron;&sigmaf; Erebus</p>");
  assert.equal(r.text, "du [Greek] des Septante, le [Greek] Erebus");
  assert.equal(r.greek, 2);
});

test("unknown named entities are kept and reported", () => {
  const r = htmlToText("<p>a &bogus; b &amp; c</p>");
  assert.equal(r.text, "a &bogus; b & c");
  assert.deepEqual(r.unknownEntities, ["bogus"]);
});

test("Hebrew run with spaces is one placeholder", () => {
  const r = htmlToText("<p><b>terre - </b>הארץ ואת השמים את אלהים ברא בראשית Bereshith bara</p>");
  assert.equal(r.text, "**terre -** [Hebrew] Bereshith bara");
  assert.equal(r.hebrew, 1);
  assert.equal(r.greek, 0);
});

test("Greek letters on their own", () =>
  assert.equal(htmlToText("<p>comme α alpha et ω omega</p>").text, "comme [Greek] alpha et [Greek] omega"));

test("punctuation inside a Greek run stays in the run", () => {
  const r = htmlToText("<p>Κ.αι ειδεν ὁ Θεος ὁτι καλον - Et Dieu vit</p>");
  assert.equal(r.text, "[Greek] - Et Dieu vit");
  assert.equal(r.greek, 1);
});

test("a dash between Greek words stays in the run", () =>
  assert.equal(replaceScripts("ΓΕΝΕΣΘΩ ΦΩΣ- και εγενετο. Ensuite").text, "[Greek]. Ensuite"));

test("Hebrew next to Greek gives two placeholders", () => {
  const r = replaceScripts("אלהים θεος");
  assert.equal(r.text, "[Hebrew] [Greek]");
  assert.deepEqual([r.hebrew, r.greek], [1, 1]);
});

test("unknown tags are reported and their text kept", () => {
  const r = htmlToText("<p>a <sup>1</sup></p>");
  assert.equal(r.text, "a 1");
  assert.deepEqual(r.unknownTags, ["sup"]);
});

test("spaces collapse and lines are trimmed", () =>
  assert.equal(htmlToText("<p>  a   b  </p>\n<p> c </p>").text, "a b\n\nc"));
