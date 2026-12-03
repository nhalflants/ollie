---
title: Research — Choosing the verses of the day
status: parked (2026-12-03), resume before building the verse-of-the-day card (F2 item 2)
updated: 2026-12-03
decision: "The verse of the day is picked by date from a short bundled list of chosen verses (option C), keyed by our verse keys and read from bible.db, so it works offline and is the same for every reader on a given date. The list grows into F2's 366-entry calendar that follows the church seasons. Open: the balance of themes."
read-when: Before writing or changing the verse-of-the-day list, or building the verse-of-the-day card on Aujourd'hui.
related:
  - docs/product/features.md # F2 Today (verse of the day), F15 content safety
  - docs/brand/foundations.md # reverence, sound content
  - docs/research/online-content-and-rss.md # the readings card that shares the screen
---

# Choosing the verses of the day

## Why it came up

On 2026-12-03, while planning the daily readings card on Aujourd'hui, we saw a gap: a reader with no active plan who is offline would see an empty screen once « Reprendre la lecture » is removed. The proposed fix was a verse of the day that is always there. F2 already specifies one (item 2): the same verse for every reader on a given date, bundled so it works offline, changing at local midnight, opening Lire at that verse on tap.

## Decided so far

- **Pick by date, not at random on each visit.** A verse that changes every time the tab gains focus feels arbitrary and can't be shared as "today's verse".
- **Pick from a chosen list, not the whole Bible (option C).** A random draw from the whole Bible lands on genealogies and verses that need context ("Judas went and hanged himself", Mt 27:5), which goes against foundations (reverence, sound content).
- Options we ruled out: A, a random verse from all of JND on each visit, and B, a pick by date from all of JND.
- **Shape:** a bundled JSON of verse keys (text read from `bible.db`), first about 60 entries, growing into the 366-entry calendar F2 asks for.
- **Screen order** (top to bottom): verse of the day (always shown), readings of the day (only when the feed works), plan card (only when a plan is active). F2 says the screen must fit an iPhone SE (3rd gen) without scrolling, so check it there.

## Open question

The popular lists are mostly reassurance ("do not fear", "do not be anxious"). Should Oliva's verse of the day follow that, or deliberately mix in praise, wisdom, Jesus's own words and calls to act? The answer decides which verses go in.

## What the data says

- **YouVersion:** the most-engaged verse was Isaiah 41:10 in 2020, 2022, 2023 and 2025, and Philippians 4:6 in 2024. Jeremiah 29:11 and Romans 12:2 rank high. Psalms is the most-read book. The top search terms in 2025 were "love", "anxiety" and "peace". ([Christian Post](https://www.christianpost.com/news/youversion-reveals-top-bible-verse-of-2025.html), [Baptist Press](https://www.baptistpress.com/resource-library/news/isaiah-4110-psalms-23-and-91-among-most-popular-bible-app-verses-for-2025/))
- **Bible Gateway, top 100 of 2026** ([source](https://www.biblegateway.com/learn/bible-verses/top-verses-2026-year-in-review/)): ranked by page views, NIV, with a chapter view split across its verses. All of Psalm 23 and Psalm 91 fill 23 of the top 25 places, and Psalms make up 44 of the 100, so some verses rank only because their chapter does (Psalm 91:13, "tread on the lion and the cobra"). John 3:16 is its most-searched verse.
- **Sources disagree.** OpenBible.info compared the 2014 top 10s of Bible Gateway, YouVersion and Twitter and found only Proverbs 3:5 in all three ([source](https://www.openbible.info/blog/2014/12/bible-on-twitter-in-2014/)).
- **Bias:** English-language, mostly US Protestant apps, skewed toward comfort. Oliva is French, reads Darby and AELF, and follows the Catholic liturgical year.

## Checked against bible.db (top 100 of 2026)

- All 100 exist in both JND and AELF.
- JND length: median 113 characters, and 91 of the 100 are 200 characters or fewer. The longest are Philippians 4:8 (328), 1 Corinthians 10:13 (264), Isaiah 9:5 (249), Hebrews 4:12 (245) and Galatians 2:20 (228).
- **Verse numbers don't carry over.** English lists number the Psalms and some Old Testament chapters differently from our Bible text, which follows the Hebrew numbering. Imported as they are, they show the wrong verse:

  | English list | Our key | JND |
  |---|---|---|
  | Psalm 46:10 | `PSA.46.11` | « Tenez-vous tranquilles, et sachez que je suis Dieu… » (our 46:10 is « Il a fait cesser les guerres… ») |
  | Isaiah 9:6 | `ISA.9.5` | « Car un enfant nous est né… » |
  | Psalm 34:18 | `PSA.34.19` | « L'Éternel est près de ceux qui ont le cœur brisé… » |
  | Psalm 4:8 | `PSA.4.9` | « Je me coucherai, et aussi je dormirai en paix… » |

- **About a quarter open on context in French:** « Car… », « Il… », « Mais… », « Et… ». Examples: John 3:16 (« Car Dieu a tant aimé le monde »), Romans 12:2, Galatians 5:22, Psalm 91:4 (« Il te couvrira de ses plumes »). Some still read well on their own; each needs reading.

## Recommended method

1. **Collect candidates.**
   - The Bible Gateway top 100, keeping the best verse of each psalm rather than all of them.
   - YouVersion's yearly winners.
   - Verses tied to the church seasons F2 names: Advent, Christmas, Lent, Holy Week, Easter and Pentecost.
2. **Filter with a script against bible.db.**
   - The verse exists in JND and AELF under the same key.
   - It is 200 characters or fewer in JND (check the card on an iPhone SE).
   - No book appears too often, and there is a balance between the Old and New Testaments.
3. **Read each candidate in French.** It must stand alone without its context, and its key must use our numbering (the table above).
4. **Store it** as `src/data/votd/verses.json` (key, theme, season), with a checker in the style of `scripts/validate-plans.mjs`: keys exist in both versions, the length limit, no duplicates.
5. **Human review before shipping** (F15 content safety). The seasonal calendar needs the date of Easter, a small pure function, to place Lent, Holy Week, Easter and Pentecost.

## Appendix: Bible Gateway top 100 of 2026 (English references, English numbering)

Psalm 23:4, 23:5, 23:1, 23:6, 23:3, 23:2 · Psalm 91:11 · Jeremiah 29:11 · Psalm 91:1, 91:4, 91:2, 91:12, 91:10, 91:7, 91:15, 91:16, 91:14, 91:9, 91:5, 91:3, 91:8, 91:13, 91:6 · John 3:16 · Isaiah 41:10 · Romans 8:28 · Romans 12:2 · Philippians 4:6 · Matthew 6:33 · Philippians 4:7 · Joshua 1:9 · Ephesians 6:12 · Philippians 4:13 · Philippians 4:8 · Isaiah 40:31 · John 14:6 · Psalm 121:8 · Proverbs 3:5, 3:6 · Psalm 121:7, 121:2 · Matthew 11:28 · Psalm 121:1, 121:3, 121:4, 121:5, 121:6 · 1 Peter 5:7 · 2 Corinthians 5:17 · Isaiah 54:17 · John 16:33 · 2 Timothy 1:7 · Psalm 1:3 · Matthew 28:19 · 2 Corinthians 12:9 · Matthew 28:20 · Psalm 46:10 · Isaiah 53:5 · Psalm 34:18 · Colossians 3:23 · Ephesians 3:20 · John 14:27 · Galatians 5:22 · Psalm 1:2, 1:1 · Galatians 6:9 · Ephesians 2:10 · Psalm 100:4 · Romans 12:1 · Hebrews 4:12 · Philippians 4:19 · Isaiah 43:19 · Ephesians 2:8 · Romans 5:8 · 1 John 1:9 · Psalm 27:14 · Matthew 5:16 · 2 Corinthians 10:5 · Genesis 1:27 · John 10:10 · Galatians 5:23 · Isaiah 9:6 · Psalm 4:8 · Psalm 27:4 · Psalm 1:6 · Philippians 1:6 · 1 Corinthians 13:4 · 1 Peter 2:9 · Psalm 1:4 · 1 Corinthians 13:7 · Psalm 1:5 · Psalm 139:14 · Psalm 27:1 · James 5:16 · 2 Timothy 3:16 · Hebrews 12:2 · Galatians 2:20 · 1 Corinthians 10:13 · Proverbs 4:23 · 1 Thessalonians 5:18
