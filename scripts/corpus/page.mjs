// Reads a bible-strong.app commentary chapter page: the source's title, author and rights, and one
// section per commented verse range (<section id="v<start>-<end>">), in page order.
// The introduction of a book is the section "v0-0" (start = end = 0).

import { htmlToText } from "./html-to-text.mjs";

const plain = (html) => htmlToText(html).text;

/** Key of a section in the corpus: GEN.1.1, GEN.1.1-31, or GEN.intro for verse 0. */
export function rangeKey(book, chapter, start, end) {
  if (start === 0) return `${book}.intro`;
  return start === end ? `${book}.${chapter}.${start}` : `${book}.${chapter}.${start}-${end}`;
}

/**
 * @returns {{ title: string, author: string, rights: string,
 *             sections: { start: number, end: number, heading: string, html: string }[] }}
 */
export function parsePage(html) {
  const from = html.indexOf("<article");
  const to = html.indexOf("</article>", from);
  if (from === -1 || to === -1) throw new Error("no <article> in page");
  const article = html.slice(from, to);

  const h1 = article.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
  const title = plain(h1.match(/<span[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? "");
  const author = plain(article.match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "");

  // Footer: "<title> — <author>. <rights>", the article's last paragraph.
  const paragraphs = [...article.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)];
  const footer = plain(paragraphs.at(-1)?.[1] ?? "");
  const prefix = `${title} — ${author}. `;
  const rights = footer.startsWith(prefix) ? footer.slice(prefix.length) : footer.replace(/^.*? — .*?\. /, "");

  const sections = [];
  for (const part of article.split(/(?=<section id="v)/).slice(1)) {
    const [, start, end] = part.match(/^<section id="v(\d+)-(\d+)"/);
    const heading = plain(part.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? "");
    const bodyStart = part.match(/<div class="commentary-section[^"]*">/);
    const bodyEnd = part.lastIndexOf("</div></section>");
    if (!bodyStart || bodyEnd === -1) throw new Error(`section v${start}-${end}: no commentary body`);
    const html = part.slice(bodyStart.index + bodyStart[0].length, bodyEnd);
    sections.push({ start: Number(start), end: Number(end), heading, html });
  }
  return { title, author, rights, sections };
}
