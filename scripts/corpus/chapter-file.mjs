// Writes a corpus chapter file (front matter + one "## <key> — <heading>" section per verse range),
// reads its sections back with exact line ranges, and builds a book's index from those files.
// The Markdown files are the source of truth; the index can always be rebuilt from them.

const FRONT_MATTER_KEYS = ["source", "title", "author", "rights", "book", "chapter", "url"];
const HEADING = /^## ([A-Z0-9]{3}\.(?:intro|\d+\.\d+(?:-\d+)?)) — /;
const KEY = /^([A-Z0-9]{3})\.(?:intro|(\d+)\.(\d+)(?:-(\d+))?)$/;

const yamlValue = (value) => {
  const text = String(value);
  return /: |^["'#&*!|>%@`{[]/.test(text) ? JSON.stringify(text) : text;
};

/** Renders one source's chapter as Markdown, ending with a single newline. */
export function renderChapter(meta, sections) {
  let out = `---\n${FRONT_MATTER_KEYS.map((key) => `${key}: ${yamlValue(meta[key])}`).join("\n")}\n---\n`;
  for (const { key, heading, text } of sections) out += `\n## ${key} — ${heading}\n\n${text}\n`;
  return out;
}

/** Sections of a chapter file: key, 1-based inclusive [heading line, last non-blank line], size. */
export function readSections(markdown) {
  const lines = markdown.split("\n");
  const starts = [];
  lines.forEach((line, i) => {
    const match = line.match(HEADING);
    if (match) starts.push({ key: match[1], index: i });
  });
  return starts.map(({ key, index }, n) => {
    let last = (n + 1 < starts.length ? starts[n + 1].index : lines.length) - 1;
    while (last > index && lines[last].trim() === "") last--;
    const chars = lines.slice(index, last + 1).join("\n").length;
    return { key, lines: [index + 1, last + 1], chars };
  });
}

/**
 * Builds a book's index from its chapter files.
 * @param {{ source: string, file: string, markdown: string }[]} files  file paths relative to data/corpus/
 * @param {string[]} sourceOrder  source ids in sources.json order
 */
export function buildIndex(book, files, sourceOrder) {
  const rank = (source) => {
    const at = sourceOrder.indexOf(source);
    return at === -1 ? sourceOrder.length : at;
  };
  const ordered = [...files].sort(
    (a, b) => rank(a.source) - rank(b.source) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0),
  );

  const intro = [];
  const verses = new Map(); // "chapter.verse" sort key → { key, entries }
  for (const { source, file, markdown } of ordered) {
    for (const { key, lines, chars } of readSections(markdown)) {
      const [, code, chapter, start, end] = key.match(KEY);
      if (code !== book) throw new Error(`${file}: section ${key} is not in ${book}`);
      if (chapter === undefined) {
        intro.push({ source, file, lines, chars });
        continue;
      }
      for (let verse = Number(start); verse <= Number(end ?? start); verse++) {
        const verseKey = `${book}.${chapter}.${verse}`;
        if (!verses.has(verseKey)) verses.set(verseKey, { chapter: Number(chapter), verse, entries: [] });
        verses.get(verseKey).entries.push({ source, range: key, file, lines, chars });
      }
    }
  }

  const sorted = [...verses].sort(([, a], [, b]) => a.chapter - b.chapter || a.verse - b.verse);
  return { book, intro, verses: Object.fromEntries(sorted.map(([key, { entries }]) => [key, entries])) };
}
