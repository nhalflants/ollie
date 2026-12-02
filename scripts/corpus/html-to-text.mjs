// Converts the HTML of one commentary section (bible-strong.app) into Markdown text for the corpus.
// Rules (docs/superpowers/specs/2026-12-02-commentary-corpus-design.md, "Text rules"):
//   <p>, <div> and <li> are paragraphs; list items start with "- " and follow each other on single
//   lines; <br> is a line break; <a> becomes its visible text; <em>/<i> → *…*, <strong>/<b> → **…**
//   with edge spaces moved outside; entities decoded; spaces collapsed; NFC.
//   Every run of Hebrew or Greek letters becomes [Hebrew] or [Greek] (see replaceScripts).

const KNOWN_TAGS = new Set(["p", "li", "ul", "ol", "br", "a", "em", "i", "strong", "b", "span", "div"]);
const BLOCK_TAGS = new Set(["p", "li", "div", "ul", "ol"]);
const EMPHASIS = { em: "*", i: "*", strong: "**", b: "**" };

// Named entities are case-sensitive. Adam Clarke's Greek is written as HTML Greek entities (&Pi;&epsilon;…).
const GREEK_NAMES = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta", "Iota", "Kappa",
  "Lambda", "Mu", "Nu", "Xi", "Omicron", "Pi", "Rho", null, "Sigma", "Tau", "Upsilon", "Phi", "Chi", "Psi", "Omega"];
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", ndash: "–", mdash: "—", hellip: "…",
  sigmaf: "ς", thetasym: "ϑ", upsih: "ϒ", piv: "ϖ",
};
GREEK_NAMES.forEach((name, i) => {
  if (!name) return; // U+03A2 is unassigned; its lowercase slot is final sigma (sigmaf, above)
  ENTITIES[name] = String.fromCodePoint(0x391 + i);
  ENTITIES[name.toLowerCase()] = String.fromCodePoint(0x3b1 + i);
});

function decodeEntities(text, unknown) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, name) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code === 0xa0 ? " " : String.fromCodePoint(code);
    }
    if (name in ENTITIES) return ENTITIES[name];
    unknown.add(name);
    return whole;
  });
}

// A run starts and ends on a letter of the script and may hold spaces and punctuation between letters.
const BETWEEN = " .,;:·'’()\\-̀-ͯ";
const HEBREW = "֐-׿יִ-ﭏ";
const GREEK = "Ͱ-Ͽἀ-῿";
const run = (letters) => new RegExp(`[${letters}](?:[${letters}${BETWEEN}]*[${letters}])?`, "gu");
const HEBREW_RUN = run(HEBREW);
const GREEK_RUN = run(GREEK);

/** Replaces each run of Hebrew letters with [Hebrew] and each run of Greek letters with [Greek]. */
export function replaceScripts(text) {
  let hebrew = 0;
  let greek = 0;
  const out = text
    .replace(HEBREW_RUN, () => (hebrew++, "[Hebrew]"))
    .replace(GREEK_RUN, () => (greek++, "[Greek]"));
  return { text: out, hebrew, greek };
}

const tidy = (text) =>
  text
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .join("\n")
    .replace(/^\n+|\n+$/g, "");

/** Converts a section's HTML into Markdown text, with Hebrew and Greek replaced by placeholders. */
export function htmlToText(html) {
  const blocks = []; // { li: boolean, text: string }
  const unknown = new Set();
  const unknownEntities = new Set();
  const openBlocks = [];
  const emphasis = []; // { tag, marker, nested, start }
  let current = "";
  let closedAt = -1; // where the last emphasis run closed, and its marker
  let closedMarker = "";

  const flush = () => {
    const text = tidy(current);
    if (text) blocks.push({ li: openBlocks.includes("li"), text });
    current = "";
    emphasis.length = 0;
    closedAt = -1;
  };

  const token = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[^<]+|</g;
  for (const [whole, closing, rawTag] of html.matchAll(token)) {
    if (whole.startsWith("<!--")) continue;
    if (!rawTag) {
      current += decodeEntities(whole.replace(/[\r\n\t]+/g, " "), unknownEntities);
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (!KNOWN_TAGS.has(tag)) unknown.add(tag);
    if (tag === "br") {
      current += "\n";
    } else if (BLOCK_TAGS.has(tag)) {
      flush();
      if (closing) {
        const at = openBlocks.lastIndexOf(tag);
        if (at !== -1) openBlocks.splice(at);
      } else {
        openBlocks.push(tag);
      }
    } else if (EMPHASIS[tag]) {
      const marker = EMPHASIS[tag];
      if (!closing) {
        // Bold inside bold (or italic inside italic) is one run: Markdown cannot nest the same marker.
        const nested = emphasis.some((e) => e.marker === marker && !e.nested);
        // Two runs back to back ("**24.****Que**") would merge their markers: separate them by a space.
        if (!nested && closedAt === current.length && closedMarker === marker) current += " ";
        emphasis.push({ tag, marker, nested, start: current.length });
        continue;
      }
      const at = emphasis.map((e) => e.tag).lastIndexOf(tag);
      if (at === -1) continue;
      const { start, nested } = emphasis[at];
      emphasis.splice(at, 1);
      if (nested) continue;
      const inner = current.slice(start);
      const [, lead, body, trail] = inner.match(/^(\s*)([\s\S]*?)(\s*)$/);
      current = current.slice(0, start) + (body ? `${lead}${marker}${body}${marker}${trail}` : inner);
      if (body && !trail) [closedAt, closedMarker] = [current.length, marker];
    }
  }
  flush();

  let text = "";
  blocks.forEach((block, i) => {
    if (i > 0) text += block.li && blocks[i - 1].li ? "\n" : "\n\n";
    text += block.li ? `- ${block.text}` : block.text;
  });

  // An entity still in the text was escaped twice (&amp;alpha;): report it, it may hide Greek.
  for (const [, name] of text.matchAll(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi)) unknownEntities.add(name);

  const replaced = replaceScripts(text.normalize("NFC"));
  return { ...replaced, unknownTags: [...unknown].sort(), unknownEntities: [...unknownEntities].sort() };
}
