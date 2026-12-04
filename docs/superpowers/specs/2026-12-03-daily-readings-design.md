---
title: Daily readings on Aujourd'hui — card and readings page (design)
status: draft 2026-12-03, reviewed, awaiting approval
updated: 2026-12-04 (compact contents card)
read-when: Before building or changing the daily readings card, the readings page, or anything in domains/daily-readings.
related:
  - docs/research/online-content-and-rss.md # the feed, the proof of concept, the online rules
  - docs/research/verse-of-the-day.md # parked: the card that will always fill the screen
  - docs/product/features.md # F2 Today, F15 Data, offline, privacy
  - docs/brand/foundations.md # voice, Oliva never sad because of the user, no tracking
  - docs/brand/design-system.md # tokens, type, motion
  - docs/engineering/architecture.md # domains, lib/, import rules
---

# Daily readings on Aujourd'hui (design)

From the 2026-12-03 discussion.

## Why

Many of Oliva's readers follow the Church's daily readings. The proof of concept showed that the Catholic Online feed can be fetched and parsed, and that its references resolve in our JND text: 75 of 78 over four weeks. This step puts the day's first reading and Gospel on Aujourd'hui, with a page to read them in full. It is also the app's first online content, so it sets the rules for being online in an offline-first app. It is built as a domain (`domains/daily-readings`) because daily-readings notifications will reuse it.

## Goals

- **A readings card on Aujourd'hui:** the day's first reading (and second, when there is one) and the Gospel, as French references, under a date marker that makes clear which day the readings belong to.
- **A readings page:** a tap on the card opens one scrollable page with the day's readings in JND, verse by verse.
- **When it works, it's there; when it doesn't, nothing shows.** Offline, a failed fetch or an unreadable feed never puts an error on Aujourd'hui.
- **A domain `domains/daily-readings`,** fetched with React Query, that a future notification can use without the UI.

## Non-goals (this step)

- **Saving the readings to the device.** Nothing is stored: no cache, no offline copy. React Query's in-memory cache only lasts while the app runs.
- **The responsorial psalm,** on the card or the page.
- **Interactive verse numbers** on the readings page. They show but do nothing.
- **Notifications, widgets, a readings history** or other dates.
- **The verse of the day** (parked: `docs/research/verse-of-the-day.md`).
- **The error logger** (Sentry is the candidate). Failures go through one reporting function that only logs for now.
- **AELF text** for books JND lacks. The AELF version still needs permission before shipping.

## Anti-goals (a failure even if it works)

- **Showing a reading as today's when it isn't.** The date marker must always tell the truth about the readings' day.
- **Showing the wrong or partial text as a complete reading.** A passage that isn't fully in JND is never opened as if it were.
- **An error, spinner or sad Oliva on Aujourd'hui because a third-party site is down or the reader is on the metro.** The home screen stays calm (F2).
- **Moving Lire's progress, likes or resume point** by reading the day's readings.

## Approaches considered

There are two separate choices: where the code lives, and how the fetching and its state are handled.

| | Hand-written in-memory store | React Query |
|---|---|---|
| **`features/today`** | Smallest change, follows "start local" (architecture rule 4) | One `useQuery` in a feature hook |
| **`domains/daily-readings`** | Reusable, but focus refetch, retries and deduplication written by hand | **Chosen** |

**Chosen: `domains/daily-readings` with React Query.** The name avoids "reading", which the architecture doc keeps as a product word (reading plans, reading days).
- **Why the domain:** daily-readings notifications are planned, and a notification can't import a feature. Moving there now avoids a second move.
- **Why React Query:** it gives us refetch on focus, retries with backoff and deduplication now. Saving to the device (a persister) and invalidation can be added later without restructuring.

Rejected: staying in `features/today`, because the notifications are coming, and a hand-written store, because it rebuilds what React Query provides.

## The card

Placed where the « Bientôt ici » placeholder is today (the placeholder goes), between the plan card and « Reprendre la lecture ».

```
┌────────────────────────────────────────┐
│ Lectures du jour                    ›  │
│ Jeudi 3 décembre                       │
│                                        │
│ 1re lecture   Isaïe 26, 1-6             │
│ Évangile      Matthieu 7, 21.24-27      │
└────────────────────────────────────────┘
```

- **Compact contents card:** one surface, a sentence-case heading, a text date and plain reading rows. No calendar tile, accent bars, separate row backgrounds or row controls.
- **Readings' date equals the reader's local date:** the heading reads « Lectures du jour » and the caption gives the full **readings' date** (the feed's date, not the device's).
- **Readings from yesterday** (the reader's local date minus one):
  - The heading names the day: « Lectures de mercredi 2 décembre ».
  - **Before the feed's change-over hour,** the caption adds « Celles d'aujourd'hui arrivent vers 9 h ». The time is the reader's local time at midnight US Pacific.
  - **After that hour** (the feed is late), there is no second line.
- **Readings from tomorrow**, which only happens west of California or with a wrong device clock: the heading names the day, no caption.
- **Readings older than yesterday:** no card, reported as an error. The feed has stopped updating, and its newest day could be weeks old (it keeps 28 days).
- **One button:** the whole card opens the readings page at the top, with one subtle chevron at the upper right to signal navigation. The chevron is decorative, not a separate button or VoiceOver element. The rows don't open anything on their own. VoiceOver reads the card as one button: header, then each reading (« texte non disponible » after an incomplete one). When no reading can be opened, the card isn't a button and has no chevron.
- **Rows:** « 1re lecture », « 2e lecture » (when the feed has a "Reading 2") and « Évangile », each with its label beside its reference. Labels share a column that scales with Dynamic Type; references wrap without truncation. Above a font scale of 1.5, each label stacks above its reference. On days with more readings (the Easter Vigil, Christmas Masses), the card shows only these three; the page shows them all.
- **References in French**, written the French liturgical way:
  - **Book name:** always **AELF's** name, the one French Catholics hear at Mass (« Isaïe », « Ézékiel », « Habaquc »), even though the page's text is Darby's. This applies to every book, including those JND lacks (« Sagesse »).
  - **Pieces of the same reading are merged** in reading order. Same chapter: « Matthieu 7, 21.24-27 ». Several chapters: « Isaïe 63, 16-17.19 ; 64, 2-7 ».
  - **Verse letters are dropped** ("16b" shows as 16), because the page shows the whole verse.
- **Type and colour:** semantic tokens only (design-system). Heading: `uiTitle`; date and row labels: `uiCallout`; references: `uiBody`. Labels use `text.secondary`, available references `text.primary`; unavailable rows use `text.tertiary`. No gold is used in the card.

**When rows and the card show**

| Case | Result |
|---|---|
| Every piece of a reading is read and fully in JND | Plain row with its reference; the card opens the page |
| A piece's book is missing from JND (Wisdom), or verses are missing (Revelation 1:14-22) | Row shown with its reference, muted. Reported. |
| A piece's reference can't be read, other pieces can | The reading is **incomplete**: row shown with the pieces it could read, muted. Reported. A shortened reading is never shown as complete. |
| No row can be opened | Card shown, not a button, no chevron |
| No piece of a reading can be read | Row hidden, reported |
| No row left | No card |
| Readings older than yesterday | No card, reported |
| Offline, timeout, HTTP error, not RSS, no dated item | No card, reported |
| Loading | Nothing. The card fades in when ready. |

**Motion:** the card fades in (`duration.reveal`, `easing.out` from `src/theme/motion.ts`), and what sits below glides to its new place with a layout transition. Under Reduce Motion it appears without animation.

**Pull-to-refresh** on Aujourd'hui's scroll view fetches the readings again. This is the only retry the reader sees.

## « Reprendre la lecture »

Shown only when no plan is active, until the verse-of-the-day card ships, at which point it is removed entirely. When a plan is active, the plan card's « Continuer » already leads into reading, and Lire is one tap away. When no plan is active and the readings fail, the button keeps Aujourd'hui from being empty.

## The readings page

Route `src/app/(tabs)/today/readings.tsx`, pushed onto the Aujourd'hui stack (back button « Aujourd'hui »). It always opens at the top.

```
‹ Aujourd'hui
  JEUDI 3 DÉCEMBRE
  1re lecture · Isaïe 26, 1-6
  ¹ En ce jour-là sera chanté ce cantique…
  ² Ouvrez les portes, et la nation juste…
  …
  Évangile · Matthieu 7, 21.24-27
  ²¹ Ce ne sont pas tous ceux qui me disent…
        · · ·
  ²⁴ Quiconque donc entend ces miennes paroles…
```

- **Content:** every reading the feed gives, in order (1re lecture, 2e lecture…), then the Gospel, with no psalm. Each has a heading (label · French reference), then its verses from bible.db's JND.
- **Verses:** each verse shows its label as a small number (`verseNumber`). Numbers are not interactive. Scripture is EB Garamond 20/30 (`scriptureReading`): the card size (17) reads small and thin over whole passages. The verse number takes the paragraph's line height (design-system §2.2), or iOS crops the first line and squeezes the rest.
- **Gaps** between pieces of one reading (verses 22–23 skipped) show as a centred « · · · ».
- **Incomplete readings** (a book or verses missing from JND, or a piece that couldn't be read) keep their heading, with one muted line in place of the text: « Ce texte n'est pas dans la traduction Darby. » No partial text is shown.
- **Data:** the page reads the same React Query query as the card, so it doesn't fetch again while the data is fresh. If the cache is empty, for example after the app was killed and the page restored, it fetches. If that fails, the page shows the date heading and one plain line, « Les lectures ne sont pas disponibles pour le moment. », rather than an error screen.
- **No side effects:** reading here doesn't mark verses read, move the resume point, or show likes.

## Data and code

### `src/domains/daily-readings/` (new domain)

- **`types.ts`:** `ReadingRef`, `DailyReadingsItem`, `BiblePassage` (moved from `features/today/utils.ts`), and a reshaped `DailyReadings`:
  - `{ date, readings: Reading[], gospel: Reading | null }`, where `Reading = { reference: string, passages: BiblePassage[], complete: boolean }`.
  - Each reading stays separate (first, second…). `reference` is the French formatted reference. `complete` is false when a piece couldn't be read (lookups in JND are added on top by the caller).
  - This replaces the proof of concept's flat `reading`/`gospel` arrays of passages.
- **`repository.ts`:** `fetchDailyReadings(signal)`. It fetches the feed (10 s timeout), parses it, takes the newest item and returns `DailyReadings`. It throws on failure. The feed URL and the English book-name table move here. French book names come from bible.db's AELF version through `@/domains/books` (`bookName("aelf", code)`), used by the reference formatter. It is the only file that knows where the readings come from (same rule as `books/repository.ts`). It can be called outside React (a future notification task, or `queryClient.fetchQuery`).
- **`utils.ts`:** the pure functions moved from `features/today/utils.ts` (`parseDailyReadingsFeed`, `parseReadingList`, `latestDailyReadings`, `parseBibleReference`, `dailyReadings`, `passageVerses`), plus new ones:
  - French reference formatting with merged pieces;
  - the relation between the readings' date and the reader's local date and time: today, yesterday before the change-over hour, yesterday after it, tomorrow, or too old;
  - the local hour when the feed changes day.

  All tested with the Node runner, with `import type` only across folders.
- **`store.ts`:** the query: its key (`["daily-readings"]`, not keyed by date, because the feed decides the date), its options (stale after 30 minutes, 2 retries with backoff) and `useDailyReadings()`.
- **`index.ts`:** the public API, named exports only.
- **The domain imports `@/domains/books`** for `BookCode`, `Chapter` and `Verse` types. Verse lookup stays injected (`passageVerses(passage, getChapter)`), so the domain doesn't hold a database.

### `src/lib/query-client.ts` (new, architecture rule 9)

- **The QueryClient.**
- **`focusManager`** connected to `AppState`, so data refetches when the app returns to the foreground.
- **`onlineManager`** connected to `expo-network`'s network state listener, so data refetches on reconnect. `expo-network` is a native module, so the app needs a new development build.
- **A reporting function** (`reportError(context, error)`) that logs with `console.warn` for now. The future logger (Sentry) plugs in here. It receives query errors, unreadable references (the `onUnparsed` callback) and incomplete passages. It never sends anything about the reader.

### Root and Aujourd'hui

- **`src/app/_layout.tsx`:** `QueryClientProvider` around the stack.
- **Aujourd'hui:**
  - The readings card is a new component in `features/today/components/`.
  - Refetch when the tab gains focus uses the React Query React Native pattern (`useFocusEffect` + `refetchQueries` on stale active queries).
  - A `RefreshControl` on the scroll view.
- **Removed:** the proof-of-concept hook `use-daily-readings-log.ts` and its `__DEV__` gate. **The feed is now fetched in production builds.**

## Privacy

From this change, every visit to Aujourd'hui can send the reader's IP address to catholic.org. No cookies or identifiers are sent. The App Store privacy label stays "Data Not Collected". The privacy page (F13) should name the request when it is written. Going through Oliva's own static CDN later removes the third party (research doc).

## Docs to update in the same change

- `docs/product/features.md`, F2: the readings card and page, its states, pull-to-refresh, and the « Reprendre la lecture » rule. **Relax the no-scroll rule:** drop the acceptance criterion "The whole screen fits without scrolling on iPhone SE (3rd gen)"; Aujourd'hui stays calm and short but may scroll a little on small phones. F15: the feed is fetched in production.
- `docs/engineering/architecture.md`: `domains/daily-readings`, `lib/query-client.ts`, React Query as the way to fetch remote data.
- `docs/research/online-content-and-rss.md`: status from proof of concept to built, the decisions on storage and states.
- `docs/README.md`: this spec, and the plan when written.

## Before building

The proof of concept's changes are uncommitted on `feat/study-db`, which is unrelated work. Move them to their own branch (or commit them there first, after asking) so this work starts from a clean base.

## Calls made in review (2026-12-03)

After the first build (2026-12-03), decided by the user: the card is one button, the page opens at the top (jump pills were tried and removed), and the page's Scripture moves to 20/30 with the verse-number line-height fix.

Decided by the user: yesterday's readings only, with the caption only before the change-over hour; AELF book names everywhere; the F2 no-scroll rule relaxed; the domain named `daily-readings`.

Settled by the writer as builder calls (correct if wrong): a reading with any unreadable piece counts as incomplete; readings stay separate in the data (`reading-1`, `reading-2`, `gospel`); the card shows at most the first reading, second reading and Gospel; verse letters are dropped from references; references use body UI type, not `label.ref`.

## Left to the builder

- Exact spacing and label-column width for the compact rows, within the design system.
- Wording of the reporting messages.
- Whether "vers 9 h" uses `Intl` with a time zone or a fixed UTC offset table for US Pacific. If neither is reliable on Hermes, drop the caption's second line.
