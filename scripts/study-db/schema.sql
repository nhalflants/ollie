-- assets/study/study.db (spec: docs/superpowers/specs/2026-12-03-study-database-design.md).
-- Read-only in the app. Built from data/studies/ by `npm run build:study`.
-- A study's verse key is book.chapter.verse || suffix, shared by every Bible version; language is the
-- language of the explanations. A section with no content has NULL content and NULL confidence.
-- Cross-references store the target only: the app quotes it from bible.db in the reader's version.

CREATE TABLE verse_studies (
  language TEXT    NOT NULL,
  book     TEXT    NOT NULL,
  chapter  INTEGER NOT NULL,
  verse    INTEGER NOT NULL,
  suffix   TEXT    NOT NULL DEFAULT '',
  biblical_meaning                    TEXT,
  biblical_meaning_confidence         REAL CHECK (biblical_meaning_confidence BETWEEN 0 AND 1),
  historical_context                  TEXT,
  historical_context_confidence       REAL CHECK (historical_context_confidence BETWEEN 0 AND 1),
  original_language                   TEXT,
  original_language_confidence        REAL CHECK (original_language_confidence BETWEEN 0 AND 1),
  life_in_biblical_times              TEXT,
  life_in_biblical_times_confidence   REAL CHECK (life_in_biblical_times_confidence BETWEEN 0 AND 1),
  did_you_know                        TEXT,
  did_you_know_confidence             REAL CHECK (did_you_know_confidence BETWEEN 0 AND 1),
  theological_significance            TEXT,
  theological_significance_confidence REAL CHECK (theological_significance_confidence BETWEEN 0 AND 1),
  application                         TEXT,
  application_confidence              REAL CHECK (application_confidence BETWEEN 0 AND 1),
  PRIMARY KEY (language, book, chapter, verse, suffix)
) WITHOUT ROWID;

CREATE TABLE verse_study_cross_refs (
  language       TEXT    NOT NULL,
  book           TEXT    NOT NULL,
  chapter        INTEGER NOT NULL,
  verse          INTEGER NOT NULL,
  suffix         TEXT    NOT NULL DEFAULT '',
  to_book        TEXT    NOT NULL,
  to_chapter     INTEGER NOT NULL,
  to_verse_start INTEGER NOT NULL,
  to_verse_end   INTEGER NOT NULL CHECK (to_verse_end >= to_verse_start),
  relationship   TEXT    NOT NULL,
  PRIMARY KEY (language, book, chapter, verse, suffix, to_book, to_chapter, to_verse_start, to_verse_end),
  FOREIGN KEY (language, book, chapter, verse, suffix)
    REFERENCES verse_studies (language, book, chapter, verse, suffix)
) WITHOUT ROWID;
