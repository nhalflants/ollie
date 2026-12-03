// Checks a verse study written by the biblical-researcher agent against prompts/verse_study.schema.json
// and against the data it claims to quote:
//   - shape, enums and types (hand-written checks that mirror the schema; no dependency);
//   - a section's content is null exactly when its status is not "ok";
//   - verse_text and every cross-reference text equal data/jnd.json word for word;
//   - every source_id names a source; every corpus source's locator is a section the corpus index lists
//     for this verse (or the book introduction); every scripture source's locator is a real verse;
//   - word counts against the role's length guidance (warnings only);
//   - the prose names no corpus source and holds no Hebrew or Greek script (errors), and does not talk
//     about interpreters ("les commentateurs", "l'auteur", centuries…), uses no grammar jargon
//     ("article", "complément"…) and has no sentence over 25 words (warnings; role §3, §4C, §8).
//
// Usage: node scripts/validate-study.mjs data/studies/GEN/GEN.1.1.json [more files…]
// Exit code 1 when any file has an error.

import { readFileSync } from "node:fs";

import { commentaryFor, loadIndex, locatorOf, parseKey, textFor } from "./study/bible.mjs";

const SECTIONS = ["biblical_meaning", "historical_context", "original_language", "life_in_biblical_times", "did_you_know", "theological_significance"];
const STATUSES = ["ok", "insufficient_evidence", "not_applicable"];
const KINDS = ["corpus", "scripture", "model_knowledge"];
// prompts/biblical_researcher.md §8, with some slack: past the upper bound by a quarter is a warning.
const WORDS = { biblical_meaning: [80, 140], historical_context: [70, 130], original_language: [60, 120], life_in_biblical_times: [60, 120], did_you_know: [30, 70], theological_significance: [80, 140], application: [60, 100] };

const PROSE_ERRORS = [
  { re: /Tyndale|Clarke|Neuch[aâ]tel|Bible annot[ée]e/i, why: "names a corpus source in the prose; state the reading and keep the source in `sources`" },
  { re: /[֐-׿Ͱ-Ͽἀ-῿]/, why: "Hebrew or Greek script in the prose; use a transliteration and put the script in `terms`" },
];
const PROSE_WARNINGS = [
  { re: /\bcommentateurs?\b|\bexégètes?\b|\bchercheurs?\b|\bspécialistes?\b|\bsavants?\b/i, why: "speaks about interpreters; write « ce verset peut être lu… »" },
  { re: /\bl['’]auteur\b|\bcertains lecteurs\b|\bP[èe]res de l['’][ÉE]glise\b|\bRashi\b/i, why: "attributes a reading to someone; state the reading itself" },
  { re: /\b[IVX]+e siècle\b|\b(?:XI|X|V|I){1,4}e s\./, why: "dates a later reading; keep to what helps understand the verse" },
  {
    re: /\barticles?\b|\bcompléments?\b|\bproposition\b|\bsubordonnée\b|\bphrase indépendante\b|\b(?:in)?accompli\b|\bqal\b|\bétat construit\b|\blemmes?\b|\bparticule\b|\bcomplément d['’]objet\b/i,
    why: "grammar term a reader would have to look up; say what the grammar does instead (role §4C)",
  },
];
// Role §8, Plain language: one idea per sentence, never more than 25 words.
const MAX_SENTENCE_WORDS = 25;

/** Sentences of a French text: split after . ! ? … (and closing quotes) followed by a space. */
export function sentences(text) {
  return text.split(/(?<=[.!?…](?:[\s\u202F\u00A0]?[»”"’)])?)\s+(?=[«"“A-ZÀ-ÖØ-Þ0-9'‘])/u).map((s) => s.trim()).filter(Boolean);
}

export function validateStudy(study) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const isStr = (v) => typeof v === "string" && v.trim() !== "";

  const top = ["reference", "display_reference", "translation", "language", "verse_text", "sections", "cross_references", "application", "sources", "generated"];
  for (const k of top) if (!(k in study)) err(`missing "${k}"`);
  for (const k of Object.keys(study)) if (!top.includes(k)) err(`unknown key "${k}"`);
  if (errors.length) return { errors, warnings };

  let key;
  try {
    key = parseKey(study.reference);
    if (key.from === null || key.from !== key.to) err(`reference must be one verse, got "${study.reference}"`);
  } catch (e) {
    err(e.message);
    return { errors, warnings };
  }
  if (study.translation?.id !== "jnd") err(`translation.id must be "jnd"`);
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(study.language ?? "")) err(`language "${study.language}" is not a language tag`);
  try {
    if (study.verse_text !== textFor(study.reference)) err(`verse_text differs from data/jnd.json for ${study.reference}`);
  } catch (e) {
    err(e.message);
  }

  // Sources.
  const ids = new Map();
  const allowed = new Set(commentaryFor(study.reference, loadIndex(key.book)).map(locatorOf));
  if (!Array.isArray(study.sources)) err("sources must be an array");
  for (const [i, s] of (study.sources ?? []).entries()) {
    const at = `sources[${i}]${s?.id ? ` (${s.id})` : ""}`;
    if (!isStr(s?.id)) err(`${at}: id missing`);
    else if (ids.has(s.id)) err(`${at}: duplicate id`);
    else ids.set(s.id, s);
    if (!KINDS.includes(s?.kind)) err(`${at}: kind must be one of ${KINDS.join(", ")}`);
    if (!isStr(s?.title)) err(`${at}: title missing`);
    for (const k of Object.keys(s ?? {})) if (!["id", "kind", "title", "author", "rights", "locator", "supports"].includes(k)) err(`${at}: unknown key "${k}"`);
    if (s?.kind === "corpus" && !allowed.has(s.locator)) err(`${at}: locator "${s.locator}" is not a corpus section listed for ${study.reference} (expected one of: ${[...allowed].join(", ") || "none"})`);
    if (s?.kind === "scripture") {
      try {
        textFor(s.locator);
      } catch (e) {
        err(`${at}: ${e.message}`);
      }
    }
    if (s?.kind === "model_knowledge" && s.locator !== null) err(`${at}: a model_knowledge source has locator null`);
  }

  // Sections.
  const checkSection = (name, sec, extra = []) => {
    const at = name;
    if (!sec || typeof sec !== "object") return err(`${at}: missing`);
    for (const k of Object.keys(sec)) if (!["status", "content", "confidence", "source_ids", ...extra].includes(k)) err(`${at}: unknown key "${k}"`);
    if (!STATUSES.includes(sec.status)) err(`${at}: status must be one of ${STATUSES.join(", ")}`);
    if (sec.status === "ok" && !isStr(sec.content)) err(`${at}: status ok needs content`);
    if (sec.status === "ok" && typeof sec.confidence !== "number") err(`${at}: status ok needs a confidence`);
    if (sec.status !== "ok" && sec.content !== null) err(`${at}: content must be null when status is ${sec.status}`);
    if (sec.confidence !== null && !(typeof sec.confidence === "number" && sec.confidence >= 0 && sec.confidence <= 1)) err(`${at}: confidence must be 0–1 or null`);
    if (!Array.isArray(sec.source_ids)) err(`${at}: source_ids must be an array`);
    for (const id of sec.source_ids ?? []) if (!ids.has(id)) err(`${at}: unknown source id "${id}"`);
    if (sec.status === "ok" && name !== "application" && (sec.source_ids ?? []).length === 0) err(`${at}: an ok section cites at least one source`);
    if (sec.status === "ok" && WORDS[name]) {
      const n = sec.content.trim().split(/\s+/).length;
      const [lo, hi] = WORDS[name];
      if (n > hi * 1.25) warnings.push(`${at}: ${n} words, guidance ${lo}–${hi}`);
    }
  };
  for (const k of Object.keys(study.sections ?? {})) if (!SECTIONS.includes(k)) err(`sections: unknown key "${k}"`);
  for (const name of SECTIONS) checkSection(name, study.sections?.[name], name === "original_language" ? ["terms"] : []);
  checkSection("application", study.application);

  const ol = study.sections?.original_language;
  if (ol && !Array.isArray(ol.terms)) err("original_language: terms must be an array");
  for (const [i, t] of (ol?.terms ?? []).entries()) {
    const at = `original_language.terms[${i}]`;
    for (const k of ["original", "transliteration", "gloss"]) if (!isStr(t?.[k])) err(`${at}: ${k} missing`);
    for (const k of Object.keys(t ?? {})) if (!["original", "transliteration", "lemma", "strongs", "grammar", "gloss"].includes(k)) err(`${at}: unknown key "${k}"`);
    if (t?.strongs != null && !/^[HG]\d{1,4}$/.test(t.strongs)) err(`${at}: strongs "${t.strongs}" is not like H7225`);
  }

  // Cross-references.
  if (!Array.isArray(study.cross_references)) err("cross_references must be an array");
  const seen = new Set();
  for (const [i, c] of (study.cross_references ?? []).entries()) {
    const at = `cross_references[${i}]${c?.reference ? ` (${c.reference})` : ""}`;
    if (!isStr(c?.relationship)) err(`${at}: relationship missing`);
    if (c?.reference === study.reference) err(`${at}: cites the verse itself`);
    if (seen.has(c?.reference)) err(`${at}: listed twice`);
    seen.add(c?.reference);
    try {
      if (parseKey(c.reference).from === null) err(`${at}: must name a verse or a range, not a whole chapter`);
    } catch {
      // textFor below reports a malformed key.
    }
    try {
      const expected = textFor(c.reference);
      if (c.text !== expected) err(`${at}: text differs from data/jnd.json (expected "${expected}")`);
    } catch (e) {
      err(`${at}: ${e.message}`);
    }
  }
  if ((study.cross_references ?? []).length > 8) warnings.push("more than 8 cross-references; the role prefers fewer, stronger ones");

  const g = study.generated ?? {};
  if (g.by !== "biblical-researcher") err(`generated.by must be "biblical-researcher"`);
  if (g.role_prompt !== "prompts/biblical_researcher.md") err(`generated.role_prompt must be "prompts/biblical_researcher.md"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.date ?? "")) err("generated.date must be YYYY-MM-DD");

  // Prose (role §3 "Present readings, not readers"): the reader sees readings, not who holds them.
  for (const [name, sec] of [...SECTIONS.map((n) => [n, study.sections[n]]), ["application", study.application]]) {
    if (sec?.status !== "ok" || !isStr(sec.content)) continue;
    for (const p of PROSE_ERRORS) if (p.re.test(sec.content)) err(`${name}: ${p.why}`);
    for (const p of PROSE_WARNINGS) {
      const m = sec.content.match(p.re);
      if (m) warnings.push(`${name}: "${m[0]}" — ${p.why}`);
    }
    for (const s of sentences(sec.content)) {
      const n = s.split(/\s+/).length;
      if (n > MAX_SENTENCE_WORDS) warnings.push(`${name}: sentence of ${n} words (max ${MAX_SENTENCE_WORDS}), split it: "${s.slice(0, 60)}…"`);
    }
  }

  const unused =[...ids.keys()].filter((id) => ![...SECTIONS.map((n) => study.sections[n]), study.application].some((s) => s?.source_ids?.includes(id)));
  if (unused.length) warnings.push(`sources never cited: ${unused.join(", ")}`);

  return { errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    process.stderr.write("Usage: node scripts/validate-study.mjs <study.json>...\n");
    process.exit(1);
  }
  let failed = false;
  for (const file of files) {
    let study;
    try {
      study = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      process.stdout.write(`✗ ${file}: not valid JSON (${e.message})\n`);
      failed = true;
      continue;
    }
    const { errors, warnings } = validateStudy(study);
    for (const w of warnings) process.stdout.write(`  warning: ${w}\n`);
    for (const e of errors) process.stdout.write(`  error: ${e}\n`);
    process.stdout.write(`${errors.length ? "✗" : "✓"} ${file}: ${errors.length} error(s), ${warnings.length} warning(s)\n`);
    if (errors.length) failed = true;
  }
  process.exit(failed ? 1 : 0);
}
