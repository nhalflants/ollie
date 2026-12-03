---
title: Research — Online content and the daily readings RSS feed
status: proof of concept (2026-12-03), development builds only
updated: 2026-12-03
decision: "Online content adds to the app and never blocks it. First try: Catholic Online's daily readings RSS feed, fetched when Aujourd'hui gains focus, parsed with fast-xml-parser; the newest day's readings and Gospel are parsed into passages, looked up in JND and logged. Not shipped: production builds never fetch it."
read-when: Before adding anything the app fetches from the network, or turning the daily-readings proof of concept into a feature.
related:
  - docs/product/features.md # F2 Today, F15 Data, offline, privacy
  - docs/brand/foundations.md # §4 No ads. No tracking.
  - docs/engineering/architecture.md
---

# Online content and the daily readings RSS feed

Until December 2026, Oliva was offline only: Bible text, plans and the verse of the day are bundled, and nothing in `src/` used the network. This note records what going online means for the app, and the proof of concept (POC) built to try it: the [Catholic Online daily readings feed](https://www.catholic.org/xml/rss_dailyreadings.php).

## The feed (measured 2026-12-03)

- RSS 2.0, `text/xml; charset=UTF-8`, about 15 KB, 28 `<item>`s (four weeks), **newest first**: today is the *first* item.
- `pubDate` reads `2026-12-03 00:00:00`, not RFC‑822, so `Date.parse` can't be trusted with it. `guid` and `link` repeat the date as `?select_date=2026-12-03`.
- `<description>` holds **references only**, in English, without the reading text: `Reading 1: Isaiah 26:1-6, Responsorial Psalm: Psalms 118:25-27, …, Gospel: Matthew 7:24-27`. A label can repeat (a psalm given in several pieces, often in reverse order). `<author>` names the translation (New Jerusalem Bible).
- The feed is built on each request in **US Pacific time** (`lastBuildDate … PST`). In Europe, from midnight to about 09:00, it has no item for the reader's date yet. The POC therefore takes the feed's newest item as today, whatever the device date.
- No CORS header, so a web build can't fetch it. iOS and Android can. HTTPS meets App Transport Security, so `app.json` needs no change.

## What going online means for the app

| Area | Impact | Proof of concept | Before shipping |
|---|---|---|---|
| Offline-first promise (F15) | Online content must add to the app, never block it. Aujourd'hui renders the same without a network. | The fetch is a side effect after render, and a failure is a log line. | Cache the last good response (localStorage polyfill, key `oliva.readings.v1`) and show it when offline. |
| Fetch layer | On SDK 58, global `fetch` is `expo/fetch` (WinterCG). It has no timeout of its own. | `AbortController`: aborts after 10 s and when the tab loses focus. Checks `res.ok`, reads `text()`. | The same, in a shared wrapper once a second online source exists (`lib/`, architecture rule 9). |
| Connectivity | `expo-network` (`useNetworkState`, `addNetworkStateListener`) ships with SDK 58, but it's a native module, so it needs a new development build. On iOS, `isInternetReachable` always equals `isConnected`. | Not used: try the request and handle the failure. | Retry when the connection returns. Never skip a request because of this flag alone. |
| Refresh | No data-fetching library in the app. | `useFocusEffect` (`expo-router`): every time Aujourd'hui gains focus. | At most once per feed date, plus when the app returns to the foreground. Add React Query only when there is more remote content (study notes from a CDN, F5). |
| Parsing | A third-party PHP endpoint can change shape, return an HTML error page or send odd entities. | `fast-xml-parser` with validation. `rss > channel` is checked, undated items are skipped, and the fixture tests are in `src/features/today/utils.test.ts`. | Same, and parse failures (unreadable references, incomplete passages, a feed that isn't RSS) go to an error logger so a feed change is noticed. Sentry is the candidate. It is a third party, so check it against foundations §4 and the privacy label ("Diagnostics"), and send only the reference and the error, never anything about the reader. |
| Date and timezone | The feed's dates are US Pacific, and the reader's are local. | The newest item is today. | Decide whether liturgical content follows the reader's local date. If it does, a source in the reader's region is better (below). |
| Source stability | We depend on a site we don't control, and it can change or disappear. | Direct request. | A scheduled job converts the feed to JSON on Oliva's static CDN (F15 already allows "static content CDN only"). The app then reads one stable format. |
| Privacy (foundations §4) | Each request shows the reader's IP address to catholic.org. No cookies or identifiers are sent. | Development builds only (`__DEV__`). | Going through Oliva's CDN removes the third party. Otherwise, mention it on the privacy page (F13). The label can stay "Data Not Collected". |
| Content and language | English book names and an English translation, but the app is French and keys verses as `ISA.26.1`. © Catholic Online. | References are logged as they come. | Map book names to codes (a table beside `data/testaments.json`) so readings open in the bundled AELF or JND text. For a French app, AELF's own readings are the natural source: French, the same translation as the bundled AELF version. Check terms of use. |
| Security | The feed is untrusted text. | Logged only. | Never render it as HTML. Open links with `expo-web-browser`. |

## The proof of concept

- `src/features/today/constants.ts`: the feed URL, the 10 s timeout, the version the readings are read in (`jnd`) and `FEED_BOOK_CODES`, which maps the feed's English book names to our codes (all 74, with variants: "The Proverbs", "Psalms", "Sirach"/"Ecclesiasticus", "Revelation"/"Apocalypse"…).
- `src/features/today/utils.ts`, pure functions tested in `utils.test.ts`:
  - `parseDailyReadingsFeed` (XML to `DailyReadingsItem[]`), `parseReadingList` (description to `{ label, reference }[]`) and `latestDailyReadings` (the newest by date, not feed order).
  - `parseBibleReference`: `"Isaiah 63:16b-64:7"` → `{ book: "ISA", from: { chapter: 63, verse: 16 }, to: { chapter: 64, verse: 7 } }`. Verse letters are dropped (the whole verse is read). Anything else (an unknown book, a list such as `7:21, 24-27`) gives `null`.
  - `dailyReadings`: an item → `{ date, reading, gospel }`, each passage `{ reference, book, from, to }`. `reading` holds "Reading 1" then "Reading 2", and `gospel` the Gospel, each sorted into reading order: the feed lists a reading's pieces backwards (`Matthew 7:24-27, Matthew 7:21`). The psalm and other parts are left out. A reference that can't be read is left out and passed to the `onUnparsed` callback, so it is reported rather than lost.
  - `passageVerses`: a passage's verses from one version through the books domain's `getChapter`, with `complete: false` when the version lacks the book or some verses.
- `src/features/today/hooks/use-daily-readings-log.ts`: on focus, it fetches and parses, logs `[daily-readings] { date, reading, gospel }`, then logs each passage's JND text. A fetch failure, a reference that can't be read or an incomplete passage is a `console.warn` for now; these go to an error logger (Sentry is the candidate) once the app has one. It's called from `TodayView`. Nothing renders.

**Resolving in JND:** bible.db's JND uses the same verse numbers as the lectionary for these readings (Isaiah 64 has 11 verses in both versions), so a feed reference maps straight to verse keys. Over the 28 days of the 2026-12-03 feed, 75 of 78 readings and Gospels resolved completely. The three that didn't: two Wisdom readings (the deuterocanonical books are only in AELF) and «&nbsp;Revelation 1:14-22&nbsp;», an error in the feed (Revelation 1 has 20 verses; the lectionary has 3:14-22). A real feature needs a rule for those: fall back to AELF, or show the reference with a link.

To see it, run the app with `npx expo start` in a development build and open **Aujourd'hui**. The entries appear in the Metro logs and appear again on each return to the tab.
