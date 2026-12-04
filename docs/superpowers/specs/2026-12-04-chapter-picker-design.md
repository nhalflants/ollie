---
title: Chapter page in the book picker (design)
status: approved 2026-12-04, built
updated: 2026-12-04
read-when: Before building or changing the chapter page (/books/[book]), marking chapters read or unread, or jumping Lire to a chapter.
related:
  - docs/superpowers/specs/2026-12-03-book-picker-design.md # the sheet this page lives in
  - docs/product/features.md # F3 Read (resume point, read rules), F7 Chapter picker
  - docs/brand/design-system.md # tokens, type
  - docs/engineering/architecture.md # features, domains, import rules
---

# Chapter page (design)

From the 2026-12-04 discussion, which followed the book picker (2026-12-03). Size: a small change.

## Why

The book picker ends on a placeholder. This step finishes F7: the reader sees a book's chapters and how far through the book they are. A tap goes to a chapter. A long-press marks a chapter read or unread, for chapters read away from the app or by mistake.

## Goals

- **Progress at the top:** «&nbsp;{n} / {total} chapitres lus&nbsp;» with the existing `ProgressBar`.
- **A compact numbered grid:** 5 square tiles per row, with the chapter number in tabular figures. The page scrolls (Psalms has 150 chapters).
- **A quiet check:** a finished chapter gets a small check in `accent.primary` (gold) in the tile's corner. Unread and partly read chapters show only their number. There is no ring and no partial state.
- **Current chapter:** the chapter Lire is on is filled with `text.primary`, with its number in `bg.app`. This inverts in dark mode.
- **Tap:** the sheet closes and Lire opens that chapter at its first verse. A tap on the current chapter only closes the sheet, and Lire stays where it was.
- **Long-press:** a native context menu with «&nbsp;Marquer comme lu&nbsp;», or «&nbsp;Marquer comme non lu&nbsp;» on a finished chapter.

## Non-goals

- Partial progress on a tile, or a choice to resume inside a chapter.
- Selecting several chapters, or marking a whole book.
- A title card or animation when Lire jumps. The sheet covers the swap.
- The chapter page from plan reading (the pill is inert there).

## Anti-goals

- Nothing that reads as a score or a debt: no locks, no "behind", no streak language. A check is the only mark.

## Approaches

**Jumping Lire to a chapter**
1. **Reopen the feed at the chapter (chosen).** Set the resume point to the chapter's first verse and remount Lire's feed, the way a version switch already does. Lire's session opens from the resume point with the tested `resumeChapter` / `verseIndex` logic. The shared `VerseFeed` is untouched.
2. **A title-card jump inside `VerseFeed`.** Rejected for now: it adds a jump path to the feed that plan reading shares, and the card would play behind a closing sheet.

**The long-press menu**
1. **`@expo/ui` `ContextMenu` (chosen).** A real iOS context menu that lifts the tile. Check it first with Psalms (150 tiles). **Fallback, if it is slow or the tile can't be styled:** a native action sheet (`ActionSheetIOS`) on long-press, with the same two labels plus «&nbsp;Annuler&nbsp;».
2. **Expo Router `Link.Menu`.** Rejected: it is made for links, and a tile doesn't navigate.

## Decided in the discussion

- Tap behaviour: open at verse 1, and the current chapter only closes the sheet (option A).
- A compact grid with quiet checked tiles, plus overall progress for the book.
- The check uses the primary colour (`accent.primary`, gold).
- Mark read / unread through a long-press native menu.
- Jump by reopening the feed. Context menu, with the action sheet as fallback.
- *Built:* the fallback was used. An `@expo/ui` `ContextMenu` around the tile never opened on the Simulator: the React Native `Pressable` inside `RNHostView` took the long-press as a tap. The tile now opens `ActionSheetIOS` on long-press («&nbsp;Chapitre {n}&nbsp;», the action, «&nbsp;Annuler&nbsp;»). Lire's jump closes the sheet with `router.dismissTo("/")`.

## My calls (correct anything)

- **Rule for "finished":** the F3 rule, per chapter, in the version being read (`isChapterFinished`), the same rule the book's check uses.
- **Mark as read** adds every verse id of the chapter in this version to the read list. That is what a completed plan day already does (`bookStore.markChapterRead`). **Mark as unread** clears the chapter's read list, including ids read in another version. Likes and the resume point are untouched. Nothing asks for confirmation, because the menu offers the opposite action.
- **Current chapter:** the chapter of `bookStore.resume`, when it is in this book.
- **Accessibility:**
  - Each tile is a button labelled «&nbsp;Chapitre 3&nbsp;», plus «&nbsp;, lu&nbsp;» and «&nbsp;, en cours de lecture&nbsp;» as they apply.
  - VoiceOver gets the menu's action as a custom action («&nbsp;Marquer comme lu&nbsp;» / «&nbsp;Marquer comme non lu&nbsp;»), because a long-press is hard to find there.
  - The progress bar's label repeats the count.
  - The gold check is pale on the light sheet (≈1.6:1), so its meaning also lives in the label.
- **Sizes:** tiles of at least 44 pt (`layout.hitTarget`), square, `radius.md`, on `bg.inset`. The gap is `spacing.sm`. The check is about 12 pt.
- **Haptic:** a light selection haptic when a chapter is marked, as the like does.

## Left to the builder

- Where the "go to chapter" signal lives. The books domain owns the resume point, and Lire's feed needs a reason to remount: a non-persisted counter beside the store, or an equivalent.
- A pure helper for the finished chapters of a book, with `node:test` tests, sharing the length pre-filter with `isBookFinished`.
- A `bookStore` method to clear a chapter, with tests through a pure helper if it has logic.
- **Docs in the same change:** F7 (grid, tap, long-press, progress), F3 (the book pill row: picking a chapter now jumps Lire), the README map.
- **Checks:** lint, typecheck, `npm test`. A Simulator pass covering Psalms scrolling, the menu, marking read and unread, the tap jumping to verse 1, a tap on the current chapter, and dark mode.
