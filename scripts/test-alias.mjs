// Resolves the app's `@/` alias (tsconfig.json paths) under `node --test`, so pure files and tests can import
// `@/domains/books/keys` like app code does. Loaded by `npm test` with `node --import`; Metro and TypeScript
// resolve the alias themselves and never load this file.

import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const SRC = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    // `@/x` is src/x.ts, src/x.tsx or the folder's index.ts; an import that names its extension is taken as is.
    for (const candidate of [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`]) {
      const url = new URL(candidate, SRC);
      if (/\.tsx?$/.test(candidate) && existsSync(url)) return nextResolve(pathToFileURL(url.pathname).href, context);
    }
    return nextResolve(specifier, context);
  },
});
