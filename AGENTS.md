This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`, organised as described in `docs/engineering/architecture.md`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Before you do anything

1. Read [`docs/README.md`](docs/README.md) — the index of every document, with when to read each.
2. Then read only the documents relevant to your task:
   - Copy, product decisions, anything user-facing → `docs/brand/foundations.md`
   - UI, components, colors, type, motion, haptics, sound → `docs/brand/design-system.md`
   - Behaviour, scope, acceptance criteria → `docs/product/features.md` (feature IDs F1–F15)
   - Adding or moving code under `src/` → `docs/engineering/architecture.md`
   - Background and rationale → `docs/research/`

## Rules that override convenience

- Use semantic design tokens from `docs/brand/design-system.md`; don't hard-code colors.
- Book references use the 3-letter codes from `data/jnd.json` (`GEN` … `REV`), e.g. `JHN.3.16`. `data/testaments.json` lists every code, including the AELF deuterocanonical books (`TOB JDT 1MA 2MA WIS SIR BAR LJE`).

## Data

- `data/jnd.json` (8 MB): `{ meta, verses: [{ code, book, chapter, verse, text }] }`, French J. N. Darby, public domain, 31,167 verses. Load it with a streaming or one-shot JSON parser; don't paste it into context.
- `data/aelf.json` (10 MB): same shape plus `short_code` and an optional `label`, French liturgical translation (© AELF, not public domain), 74 books, 35,479 verses. Built by `scripts/build-aelf.mjs`, whose header documents the numbering rules (Hebrew psalm numbers, lettered verses, verse 0). Same loading rule.
- The app never reads those files: it reads `assets/bible/bible.db`, built from them by `npm run build:bible` (`scripts/build-bible-db.mjs`). Rebuild it after changing a source. Verse keys (`GEN.1.1`, `EST.4.17a`) are shared by every version; the rules are in `docs/superpowers/specs/2026-12-02-bible-database-design.md`.
- Verse studies (`data/studies/<BOOK>/<KEY>.json`, written by the biblical-researcher agent) reach the app the same way: it reads `assets/study/study.db`, built by `npm run build:study` (`scripts/build-study-db.mjs`), which stops on any study `scripts/validate-study.mjs` rejects. Rebuild it after adding or changing studies; spec in `docs/superpowers/specs/2026-12-03-study-database-design.md`.

## Keeping docs current

When you change behaviour or design, update the matching document in the same change, and add any new file to the map in `docs/README.md`.
