/// <reference types="node" />
// Test data for the books domain: a tiny bible.db built from the real schema with node:sqlite. Tests only.

import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import type { BibleDb } from "./repository.ts";

/** A tiny bible.db: JND GEN 1 and DAN 3 (with the 3:91 remap), AELF GEN 1, EST 0 and 4, and DAN 3. */
export function fixture(): BibleDb {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("scripts/bible-db/schema.sql", "utf8"));
  db.exec(`
    INSERT INTO versions VALUES ('jnd', 'Darby', 'Public Domain'), ('aelf', 'AELF', '© AELF');
    INSERT INTO books VALUES
      ('jnd', 'GEN', 1, 'Genèse', 'old'), ('jnd', 'DAN', 2, 'Daniel', 'old'),
      ('aelf', 'GEN', 1, 'Genèse', 'old'), ('aelf', 'EST', 2, 'Esther', 'old'), ('aelf', 'DAN', 3, 'Daniel', 'old');
    INSERT INTO chapters VALUES
      ('jnd', 'GEN', 1, 1), ('jnd', 'DAN', 3, 2),
      ('aelf', 'GEN', 1, 1), ('aelf', 'EST', 0, 1), ('aelf', 'EST', 4, 3), ('aelf', 'DAN', 3, 1);
    INSERT INTO verses VALUES
      ('jnd', 'GEN', 1, 1, '', NULL, 'Au commencement'),
      ('jnd', 'DAN', 3, 91, '', '24', 'Alors le roi'),
      ('jnd', 'DAN', 3, 23, '', NULL, 'Et ces trois hommes'),
      ('aelf', 'GEN', 1, 1, '', NULL, 'AU COMMENCEMENT'),
      ('aelf', 'EST', 0, 1, 'a', NULL, 'zéro'),
      ('aelf', 'EST', 4, 17, 'b', NULL, 'b'),
      ('aelf', 'EST', 4, 17, '', NULL, 'dix-sept'),
      ('aelf', 'EST', 4, 17, 'a', NULL, 'a'),
      ('aelf', 'DAN', 3, 24, '', NULL, 'Or ils marchaient');
  `);
  return { getAllSync: (sql, params) => db.prepare(sql).all(...params) as never };
}
