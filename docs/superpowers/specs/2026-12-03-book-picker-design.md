---
title: Book picker sheet from the Lire top bar (design)
status: approved 2026-12-03, built
updated: 2026-12-03
read-when: Before building or changing the book picker sheet, its chapter screen, or the Lire top bar pill.
related:
  - docs/product/features.md # F3 Read (top bar), F7 Chapter picker and reading map
  - docs/brand/design-system.md # tokens, type
  - docs/engineering/architecture.md # where routes, features and domains live
  - docs/superpowers/specs/2026-12-02-bible-database-design.md # books, chapters, verse keys
---

# Book picker sheet (design)

From the 2026-12-03 discussion. Size: a small change.

## Why

The pill in the Lire top bar ("Genèse 3 ⌄") does nothing yet. Readers need a way to go anywhere in the Bible and to see which books they have finished. This step is the first half of F7: a sheet that lists the books. The chapter choice comes next.

## Goals

- A tap on the book pill in Lire opens a **form sheet** listing every book of the version being read, in canonical order.
- **One scrolling list with two sections:** «&nbsp;Ancien Testament&nbsp;», «&nbsp;Nouveau Testament&nbsp;». Each row shows the book name and its chapter count, for example «&nbsp;50 chapitres&nbsp;» or «&nbsp;1 chapitre&nbsp;».
- **Search:** filters books by name.
- **Read mark:** a book is marked read when every one of its chapters is finished.
- **Every book is tappable.** A tap pushes a chapter screen inside the sheet. For now that screen is a placeholder. *(Superseded 2026-12-04: the chapter page is specified in `2026-12-04-chapter-picker-design.md`.)*

## Non-goals (this step)

- Choosing a chapter, the chapter grid, jumping the feed (the next step, F7).
- Partial progress on a row («&nbsp;12/50&nbsp;», progress bars, rings). Only "finished" is shown.
- Genre sub-groups and the testament segmented control from the earlier F7 layout.
- The Discover → «&nbsp;Tous les livres&nbsp;» entry point, and the pill in plan reading (the plan day decides what is read there).
- "Mark as read / unread" by hand.

## Anti-goals

- The read mark is not a badge, a score or a streak. It is a quiet check. An unread book is never shown as missing or behind (foundations: grace, no guilt).

## Approaches

1. **Sheet route with its own stack (chosen).** A `src/app/books/` group: `_layout.tsx` (a Stack), `index.tsx` (the list), `[book].tsx` (the chapter screen). The root stack presents the group as a `formSheet`. The list uses the native header search bar (`headerSearchBarOptions`) and a `SectionList`. A book pushes `[book]` inside the sheet with a native back button and swipe-back. You get native iOS behaviour, and the chapter screen gets a route the next step builds on. **Risk:** Expo SDK 58 documents a nested stack only inside `presentation: "modal"`, and a header search bar inside a sheet is not documented. Check both on the Simulator first. **Fallback:** `presentation: "modal"` (the iOS page sheet, which looks almost the same).
2. **One sheet screen, built by hand.** A search field inside the content, and an in-place swap with our own animation. Rejected: it rebuilds the search bar, back button and swipe-back that iOS already provides, and the chapter screen gets no route.
3. **SwiftUI `List` + `.searchable` through `@expo/ui`.** Rejected: it would be the only SwiftUI screen in an app built on React Native lists.

## Decided in the discussion

- Layout A: a single list with two testament sections. No segmented control, no genre groups, no partial progress.
- Approach 1, with the `modal` fallback. *Built:* the `formSheet` holds the nested stack, the search bar and the push on iOS 26, so the fallback wasn't needed. Search uses expo-router's `<Stack.SearchBar>`: `headerSearchBarOptions` beside `Stack.Toolbar` did not deliver its text.

## My calls (correct anything)

- **The list follows the version being read** (`bookStore.version`): 66 books in Darby, 74 in AELF. The deuterocanonical books appear where `bible.db` places them in the Old Testament. Names and chapter counts come from that version.
- **Read rule:** a book is read when every chapter that version has is finished under the F3 rule. Chapters finished in a reading plan count. Nothing new is stored, because it is derived from `bookStore.read`.
- **Read mark:** a trailing `checkmark.circle.fill` in `state.success`, after the chapter count. VoiceOver reads «&nbsp;Genèse, 50 chapitres, lu&nbsp;».
- **Current book:** *(removed 2026-12-04: the sheet no longer opens scrolled to it; it opens at the top.)* It gets an 8 pt `accent.primary` dot before a semibold name, and VoiceOver adds «&nbsp;en cours de lecture&nbsp;». *(Changed while building: a gold name was ≈1.6:1 on `bg.sheet`, too faint for text.)*
- **Search:** case-, accent- and space-insensitive "contains" on the book name. «&nbsp;genese&nbsp;» finds Genèse, «&nbsp;1co&nbsp;» finds 1 Corinthiens. Sections with no match hide. With no result at all: «&nbsp;Aucun livre ne correspond à «&nbsp;{query}&nbsp;».&nbsp;» Abbreviations like «&nbsp;jn&nbsp;» wait for F9's reference table.
- **Sheet chrome:** the title «&nbsp;Livres&nbsp;», the native close button (`Stack.Toolbar`, as in the plan sheet), the large detent only (`sheetAllowedDetents: [1]`, because search needs the height), `bg.sheet` background. The search placeholder is «&nbsp;Rechercher un livre&nbsp;».
- **Rows:** book name in `ui.body` / `text.primary`. The count in `ui.callout` / `text.secondary`, tabular numerals. Section headers in `ui.title`. Native-style rows of at least 44 pt with hairline separators. Section headers don't stick, so they don't pile up under the glass header.
- **Chapter screen (placeholder, superseded by `2026-12-04-chapter-picker-design.md`):** the header title is the book name, with a back button to the list. The body reads «&nbsp;Le choix du chapitre arrive bientôt.&nbsp;» The route takes the book code (`/books/GEN`).
- **Top bar pill:** opens `/books` in Lire only. The accessibility hint becomes «&nbsp;Choisir un livre&nbsp;». In plan reading the pill stays inert.

## Left to the builder

- **Data access:** a repository query for the version's books (code, name, testament, position, chapter count) from `books` + `chapters`. The book-finished check stays cheap. A chapter can only be finished if its read list has at least `verse_count` ids, so verse ids are loaded only for chapters that pass that test. The book-finished rule lives in `domains/books/utils.ts`, and search, sections and copy live in `features/books/utils.ts`, both with `node:test` tests. Verse ids are cached per version and chapter.
- Where the list component lives: `src/features/books/` per `architecture.md`.
- **Docs in the same change:** rewrite F7's layout to match this design, change F3's «&nbsp;Tap chapter pill&nbsp;» row, and add this spec to `docs/README.md`.
- **Checks:** lint, typecheck, `npm test`, and a Simulator pass. The pass checks the sheet opens, search works, the push and back work, and the check shows on a finished book.
