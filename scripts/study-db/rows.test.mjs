import assert from "node:assert/strict";
import { test } from "node:test";

import { studyDbName, studyDbRows, studyRows } from "./rows.mjs";

const ok = (content, confidence = 0.7) => ({ status: "ok", content, confidence, source_ids: ["s"] });

function fixture() {
  return {
    reference: "GEN.3.15",
    display_reference: "Genèse 3:15",
    translation: { id: "jnd", name: "Bible J. N. Darby" },
    language: "fr",
    verse_text: "et je mettrai inimitié entre toi et la femme",
    sections: {
      biblical_meaning: ok("Sens.", 0.8),
      historical_context: { status: "insufficient_evidence", content: null, confidence: 0.5, source_ids: [] },
      original_language: {
        ...ok("Mots."),
        terms: [{ original: "זֶרַע", transliteration: "zera'", lemma: null, strongs: "H2233", grammar: null, gloss: "semence" }],
      },
      life_in_biblical_times: ok("Vie."),
      did_you_know: ok("Le savais-tu."),
      theological_significance: ok("Théologie."),
    },
    cross_references: [
      { reference: "HEB.2.14", text: "Puisque donc les enfants…", relationship: "Écho." },
      { reference: "JHN.1.1-3", text: "Au commencement était la Parole…", relationship: "Création." },
    ],
    application: ok("Pour toi."),
    sources: [{ id: "s", kind: "model_knowledge", title: "t", author: null, rights: null, locator: null }],
    generated: { by: "biblical-researcher", date: "2026-12-03", role_prompt: "prompts/biblical_researcher.md" },
  };
}

test("a study becomes one row keyed by language and verse", () => {
  const { study } = studyRows(fixture());
  assert.deepEqual(
    Object.keys(study).slice(0, 7),
    ["language", "book", "chapter", "verse", "suffix", "biblical_meaning", "biblical_meaning_confidence"],
  );
  assert.equal(Object.keys(study).length, 5 + 2 * 7);
  assert.deepEqual([study.language, study.book, study.chapter, study.verse, study.suffix], ["fr", "GEN", 3, 15, ""]);
  assert.equal(study.biblical_meaning, "Sens.");
  assert.equal(study.biblical_meaning_confidence, 0.8);
  assert.equal(study.application, "Pour toi.");
});

test("a section that is not ok stores null content and null confidence", () => {
  const { study } = studyRows(fixture());
  assert.equal(study.historical_context, null);
  assert.equal(study.historical_context_confidence, null);
});

test("terms, statuses and sources are not stored", () => {
  const { study } = studyRows(fixture());
  assert.ok(!JSON.stringify(study).includes("zera"));
  assert.ok(!Object.keys(study).some((k) => /status|source|terms|verse_text/.test(k)));
});

test("cross-references keep the target and relationship only", () => {
  const { crossRefs } = studyRows(fixture());
  assert.deepEqual(crossRefs[0], {
    language: "fr", book: "GEN", chapter: 3, verse: 15, suffix: "",
    to_book: "HEB", to_chapter: 2, to_verse_start: 14, to_verse_end: 14, relationship: "Écho.",
  });
  assert.deepEqual([crossRefs[1].to_verse_start, crossRefs[1].to_verse_end], [1, 3]);
});

test("two studies of the same verse throw, naming the key", () => {
  assert.throws(() => studyDbRows([fixture(), fixture()]), /fr GEN\.3\.15/);
});

test("the same cross-reference twice in one study throws", () => {
  const s = fixture();
  s.cross_references.push({ ...s.cross_references[0] });
  assert.throws(() => studyDbRows([s]), /GEN\.3\.15.*HEB\.2\.14/);
});

test("the name does not depend on file order", () => {
  const a = fixture();
  const b = { ...fixture(), reference: "GEN.3.16" };
  assert.equal(studyDbName(studyDbRows([a, b])), studyDbName(studyDbRows([b, a])));
  assert.match(studyDbName(studyDbRows([a])), /^study-[0-9a-f]{12}\.db$/);
});

test("the name changes when the content changes", () => {
  const a = fixture();
  const b = fixture();
  b.sections.biblical_meaning.content = "Autre sens.";
  assert.notEqual(studyDbName(studyDbRows([a])), studyDbName(studyDbRows([b])));
});
