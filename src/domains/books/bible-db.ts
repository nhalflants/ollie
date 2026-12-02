// The bundled Bible database (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).
// App-side only: it requires the asset and expo-sqlite, so tests never load it (repository.ts holds the queries).
// SQLiteProvider copies assets/bible/bible.db under BIBLE_DATABASE.name and keeps an existing copy, so the name
// carries a content hash (src/data/bible/bible-db.json, written by `npm run build:bible`): new text, new copy.

import "expo-sqlite/localStorage/install";
import { deleteDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

import { registerBibleDatabase } from "./repository";

const manifest: { name: string } = require("@/data/bible/bible-db.json");

/** Name of the last copied database, so an update can delete the copy it replaces. */
const STORAGE_KEY = "oliva.bibleDb.v1";

export const BIBLE_DATABASE = {
  name: manifest.name,
  assetSource: { assetId: require("@/assets/bible/bible.db") as number },
};

/** SQLiteProvider's onInit: register the database for the repository, then delete the previous copy. */
export async function initBibleDatabase(db: SQLiteDatabase): Promise<void> {
  registerBibleDatabase(db);
  const previous = localStorage.getItem(STORAGE_KEY);
  if (previous && previous !== BIBLE_DATABASE.name) {
    // Already gone (a reinstall, a cleared app) is fine.
    await deleteDatabaseAsync(previous).catch(() => {});
  }
  localStorage.setItem(STORAGE_KEY, BIBLE_DATABASE.name);
}
