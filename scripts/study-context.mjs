// Gathers what the biblical-researcher agent reads before analysing a verse, so its retrieval is
// exact and repeatable: the verse in J. N. Darby, the whole chapter around it, and every commentary
// section the corpus index lists for that verse (the book introduction included), with each
// section's source, rights and locator ("commentary/acbc/GEN/001.md:11-56") to cite.
// Agent: .claude/agents/biblical-researcher.md · Role: prompts/biblical_researcher.md
//
// Usage:
//   node scripts/study-context.mjs GEN.1.1            Markdown bundle for one verse.
//   node scripts/study-context.mjs --text JHN.1.1-3 HEB.11.3
//                                                     Exact Darby text of each key, as a JSON array of
//                                                     { reference, display, text }: use it for every
//                                                     cross-reference instead of quoting from memory.

import { commentaryFor, displayRef, loadIndex, loadJnd, loadSources, locatorOf, parseKey, readEntry, textFor, versesFor } from "./study/bible.mjs";

const args = process.argv.slice(2);

function main() {
  if (args[0] === "--text") {
    const keys = args.slice(1);
    if (keys.length === 0) throw new Error("--text needs at least one verse key");
    const out = keys.map((reference) => ({ reference, display: displayRef(reference), text: textFor(reference) }));
    process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    return;
  }
  if (args.length !== 1) throw new Error("Usage: node scripts/study-context.mjs <BOOK.CH.V> | --text <KEY>...");
  process.stdout.write(bundle(args[0]));
}

function bundle(key) {
  const { book, chapter, from, to } = parseKey(key);
  if (from === null || from !== to) throw new Error(`Give one verse (e.g. GEN.1.1), got "${key}"`);
  const bible = loadJnd();
  const [verse] = versesFor(key, bible);
  const sources = loadSources();
  const entries = commentaryFor(key, loadIndex(book));

  const out = [];
  out.push(`# ${key} — ${displayRef(key, bible)} (${bible.meta.title}, ${bible.meta.rights.copyright})`, "");
  out.push("## Verse text (quote it exactly in `verse_text`)", "", verse.text, "");
  out.push(`## Chapter ${verse.book} ${chapter} (literary context)`, "");
  for (const v of versesFor(`${book}.${chapter}`, bible)) out.push(`${v.verse === from ? "**" : ""}${v.verse}. ${v.text}${v.verse === from ? "**" : ""}`);
  out.push("");

  out.push(`## Commentary from the corpus (${entries.length} section${entries.length === 1 ? "" : "s"})`, "");
  if (entries.length === 0) out.push("_The corpus has no commentary for this verse yet. Say so in the study and lower confidence._", "");
  for (const e of entries) {
    const s = sources.get(e.source) ?? { title: e.source, author: "?", rights: "?" };
    out.push(`### source=${e.source} · range=${e.range} · locator=${locatorOf(e)}`);
    out.push(`_${s.title} — ${s.author} — ${s.rights}_`, "");
    // Demote the section's own "## KEY — …" heading so the bundle's outline stays readable.
    out.push(readEntry(e).replace(/^## /, "#### "), "");
  }
  return out.join("\n");
}

try {
  main();
} catch (err) {
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
}
