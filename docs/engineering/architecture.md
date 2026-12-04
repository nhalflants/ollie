---
title: Code architecture
status: active
updated: 2026-12-04
read-when: Before adding a file under src/, or moving one.
related: [../README.md, ../../AGENTS.md]
---

# Code architecture

Where code lives under `src/`, and the rules that keep it there.

## Layout

```
src/
├── app/                     routes only (Expo Router): thin files that render a feature's view
├── features/                areas of the app: a tab or a flow
│   ├── books/               the book picker sheet /books and a book's chapter screen /books/[book] (F7)
│   ├── discover/            Découvrir tab: plan shelves, shelf cards, the active plan card (F9, F16)
│   ├── plan/                the plan page /plan/[id], plan reading /plan/[id]/read and the day-complete page (F16, F6)
│   ├── today/               Aujourd'hui tab (F2), the streak card and Growth modal (F8); shows discover's active plan card
│   └── read/                the verse feed (F3): VerseFeed (shared with plan reading) and Lire's BibleFeedView
│       ├── components/      UI; the feature's top-level view is <name>-view.tsx
│       │   ├── verse-feed.tsx       VerseFeed + ReadingSession: mode-agnostic, no plan code
│       │   └── bible-feed-view.tsx
│       ├── hooks/           use-*.ts
│       ├── stores/          state shared inside the feature (*-store.ts)
│       ├── utils.ts         pure functions, no React (one file per feature): the feed, the chapter cursor, pull and transition rules
│       └── constants.ts
├── domains/                 shared models, data access and state; no UI
│   ├── books/               Bible text, verse keys, reading progress, likes, the version being read
│   │   ├── index.ts         public API
│   │   ├── keys.ts          verse keys and chapter refs (parse, build, where reading opens, the reference label): pure, the second public entry (@/domains/books/keys)
│   │   ├── types.ts
│   │   ├── repository.ts    the only file that knows where the text comes from: queries bible.db, one chapter at a time
│   │   ├── bible-db.ts      app-side only: the bible.db asset, its copy and registration (never loaded by tests)
│   │   ├── progress.ts      reading progress (read verses, likes, resume point, version) and the "finished" rule; storage and text passed in, tested on node:sqlite
│   │   └── store.ts         app side: the progress instance on localStorage (keys oliva.books.v1 and oliva.books.resume.v1) and its React hooks
│   ├── plans/               reading plans (F16): catalogue and progress, key oliva.plans.v1
│   └── streak/              five-verse reading-day history (F8): pure day arithmetic and app store, key oliva.streak.v1
├── components/              shared UI with no product logic (Button, Pill, SpriteSheet, PlantGrowth, ProgressBar…)
│   └── oliva/               the Oliva character: assets and hooks built on shared components
├── theme/                   design tokens (docs/brand/design-system.md)
└── data/                    bundled JSON: bible/bible-db.json (bible.db's copied name), plans/

assets/bible/bible.db        the read-only Bible database, built by `npm run build:bible` (Expo's default Metro config bundles `.db` assets)
```

## Rules

1. **Imports flow one way:** `app → features → domains / components → theme`. Domains never import from features or components; components never import from features.
2. **A feature is an area of the app,** such as a tab (Read, Today, Discover) or a flow (Onboarding). It usually matches a spec item (F1–F16) but isn't tied to one. Give Today or Discover a folder when they outgrow their route file.
3. **A domain is a concept several features share** (books, plans). A domain has the same files every time: `types.ts`, `repository.ts`, `store.ts`, `utils.ts`, and only the ones it needs.
4. **Start local, promote when shared.** New code goes in the feature that uses it. When a second feature needs it, move it to `domains/` (model, data or state) or `components/` (UI).
5. **`index.ts` only for domains.** Outside a domain, import `@/domains/books`, never `@/domains/books/store`. Inside, files import each other with relative paths so the index never creates a cycle. Features have no `index.ts`: routes import the exact file. Indexes list named exports, never `export *`.
   One exception: the books index loads the store and the database, so **pure code (anything `npm test` loads) imports runtime values from `@/domains/books/keys`**, the domain's pure entry for verse keys and chapter refs. Type-only imports may still use the index: they are erased. A pure file that imports the index at runtime fails `npm test`, which is the check.
6. **Inside a feature, import with relative paths** (`../utils`). Use `@/` for anything outside it.
   A feature may import another feature's component when that feature owns it and exposes it for reuse: plan → read's `VerseFeed` (with `ReadingSession`), today → discover's `ActivePlanCard`. The owning feature stays free of the importer's logic (the feed never imports `@/domains/plans`).
7. **`-view` suffix only for a feature's top-level view** (`bible-feed-view.tsx`, `BibleFeedView`). Other components have plain names.
8. **A component that grows private parts becomes a folder:** `components/day-complete-slide/index.tsx` with its parts beside it. Never nest more than two levels inside a feature.
9. **One `utils.ts` per feature** for our own pure helpers (formatting, copy, rules), tested in `utils.test.ts` beside it; no `utils/` folder. **`lib/`** (when needed) holds setup and wrappers around third-party SDKs such as analytics or notifications.
10. **Naming:** kebab-case files, `use-*` hooks, `*-store` stores in features, `StyleSheet.create` at the bottom of the component file, tests next to the file they test (`utils.test.ts`). Tests run with `npm test` (Node's built-in runner): they cover pure files only, import the file with its `.ts` extension and start with `/// <reference types="node" />`. `@/` resolves in tests too (`scripts/test-alias.mjs`, loaded with `node --import`). Pure code imports `@/theme/motion`, not `@/theme`, whose index loads React Native.

## Storage keys

On-device stores use `oliva.<domain>.v<n>` (`oliva.books.v1`, `oliva.plans.v1`, `oliva.streak.v1`). A value written much more often than the rest of its domain gets its own key, `oliva.<domain>.<part>.v<n>`, so each write stays small: the reader's resume point moves on every settled verse, so it lives in `oliva.books.resume.v1` and never rewrites the verses read in `oliva.books.v1`. Loading merges saved data with defaults, so adding a field needs no new version. Bump the version only when the shape of saved data changes after launch, and migrate the old key when you do. The streak store records up to five canonical verse keys per local calendar day, resetting at midnight. Both Lire and plan reading add encounters only after the shared feed's 1.5-second dwell; manual chapter marking does not.

## Words

- **books** is the domain (Bible text and the reader's progress through it). `src/data/bible/` keeps its name: it is the data set.
- **version** is a Bible translation in `bible.db` (`jnd`, `aelf`). **Verse key** is a verse's address shared by every version (`EST.4.17a`); **verse id** is its last part (`17a`); **label** is what the reference shows. **Chapter ref** is a chapter's address shared by every version (`JHN.3`, `EST.0`): a verse key without its verse id.
- The **chrome** is the controls over the verse feed (top bar, progress thread, action rail and the tab bar), hidden and shown together by tapping a verse. The feed that hides it shows it again when it unmounts.
- A verse is **read** once its slide has stayed settled for `READ_DWELL_MS` (1.5 s), or when its chapter is marked read. A chapter is **finished** in a version when every verse that version has is read (verses only another version has don't count against it); a book is finished when all its chapters are.
- An **active plan** is started and not finished; several can run at once. Its **current day** is the first day with an unfinished assignment, never a calendar day: plans are self-paced, so nothing falls behind.
- A **reading passage** is a whole chapter reference or `{ chapter, from, to }` with inclusive canonical verse IDs. Books-domain pure helpers select it; the generic feed consumes ordered passages. Plan progress uses whole-chapter keys or exact range keys (`JHN.11:7-36`), preserving `oliva.plans.v1` chapter progress. Completing a range marks only its selected verses read.
- **reading** stays a product word (reading plan, reading day) and a layout word (`readingTop`, `readingBottom`: the area between the bars). It is not a domain.
