import assert from "node:assert/strict";
import { test } from "node:test";

import { validateStudy } from "./validate-study.mjs";

const empty = () => ({ status: "insufficient_evidence", content: null, confidence: null, source_ids: [] });

function study() {
  return {
    reference: "GEN.1.1",
    display_reference: "Genèse 1:1",
    translation: { id: "jnd", name: "Bible J. N. Darby" },
    language: "fr",
    verse_text: "Au commencement Dieu créa les cieux et la terre.",
    sections: {
      biblical_meaning: { status: "ok", content: "Dieu est à l'origine de tout.", confidence: 0.9, source_ids: ["tyndale"] },
      historical_context: empty(),
      original_language: { ...empty(), terms: [] },
      life_in_biblical_times: { status: "not_applicable", content: null, confidence: null, source_ids: [] },
      did_you_know: empty(),
      theological_significance: empty(),
    },
    cross_references: [{ reference: "HEB.11.3", text: "Par la foi, nous comprenons que les mondes ont été formés par la parole de Dieu, de sorte que ce qui se voit n’a pas été fait de choses qui paraissent.", relationship: "La création par la parole." }],
    application: empty(),
    sources: [{ id: "tyndale", kind: "corpus", title: "Tyndale Open Study Notes", author: null, rights: null, locator: "commentary/aquifer-fr/GEN/001.md:15-17" }],
    generated: { by: "biblical-researcher", date: "2026-12-02", role_prompt: "prompts/biblical_researcher.md" },
  };
}

test("a well-formed study passes", () => {
  assert.deepEqual(validateStudy(study()).errors, []);
});

test("verse and cross-reference texts must match Darby", () => {
  const s = study();
  s.verse_text = "Au commencement, Dieu créa le ciel et la terre.";
  s.cross_references[0].text = "Par la foi…";
  const { errors } = validateStudy(s);
  assert.ok(errors.some((e) => e.startsWith("verse_text differs")));
  assert.ok(errors.some((e) => e.startsWith("cross_references[0] (HEB.11.3): text differs")));
});

test("corpus locators must be sections listed for the verse", () => {
  const s = study();
  s.sources[0].locator = "commentary/aquifer-fr/GEN/001.md:19-21"; // GEN.1.2's section
  assert.ok(validateStudy(s).errors.some((e) => e.includes("is not a corpus section listed for GEN.1.1")));
});

test("content is null exactly when the status is not ok, and ok sections cite a source", () => {
  const s = study();
  s.sections.did_you_know = { status: "insufficient_evidence", content: "Quelque chose.", confidence: 0.2, source_ids: [] };
  s.sections.biblical_meaning.source_ids = [];
  const { errors } = validateStudy(s);
  assert.ok(errors.includes("did_you_know: content must be null when status is insufficient_evidence"));
  assert.ok(errors.includes("biblical_meaning: an ok section cites at least one source"));
});

test("unknown source ids and bad Strong's numbers are errors", () => {
  const s = study();
  s.sections.biblical_meaning.source_ids = ["nope"];
  s.sections.original_language.terms = [{ original: "בָּרָא", transliteration: "bara", gloss: "créer", strongs: "1254" }];
  const { errors } = validateStudy(s);
  assert.ok(errors.includes('biblical_meaning: unknown source id "nope"'));
  assert.ok(errors.some((e) => e.includes('strongs "1254"')));
});
