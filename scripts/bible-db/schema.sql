-- assets/bible/bible.db (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).
-- Read-only in the app. A verse's shared key is book.chapter.verse || suffix ("EST.4.17a").

CREATE TABLE versions (
  id        TEXT PRIMARY KEY,
  title     TEXT NOT NULL,
  copyright TEXT NOT NULL
);

CREATE TABLE books (
  version   TEXT NOT NULL REFERENCES versions(id),
  code      TEXT NOT NULL,
  position  INTEGER NOT NULL,
  name      TEXT NOT NULL,
  testament TEXT NOT NULL CHECK (testament IN ('old', 'new')),
  PRIMARY KEY (version, code)
) WITHOUT ROWID;

CREATE TABLE chapters (
  version     TEXT NOT NULL,
  book        TEXT NOT NULL,
  chapter     INTEGER NOT NULL,
  verse_count INTEGER NOT NULL,
  PRIMARY KEY (version, book, chapter),
  FOREIGN KEY (version, book) REFERENCES books(version, code)
) WITHOUT ROWID;

CREATE TABLE verses (
  version TEXT NOT NULL,
  book    TEXT NOT NULL,
  chapter INTEGER NOT NULL,
  verse   INTEGER NOT NULL,
  suffix  TEXT NOT NULL DEFAULT '',
  label   TEXT,
  text    TEXT NOT NULL,
  PRIMARY KEY (version, book, chapter, verse, suffix),
  FOREIGN KEY (version, book, chapter) REFERENCES chapters(version, book, chapter)
) WITHOUT ROWID;
