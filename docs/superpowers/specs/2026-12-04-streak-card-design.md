---
title: Daily bread card and Growth page (design)
status: implemented
updated: 2026-12-04
read-when: Before building or changing the reading-day streak, the top card on Aujourd'hui, or the Growth page.
related:
  - docs/brand/foundations.md
  - docs/brand/design-system.md
  - docs/product/features.md
  - docs/engineering/architecture.md
  - assets/images/oliva/
---

# Daily bread card and Growth page

## Decision

The first content on Aujourd'hui is a compact, tappable streak card. It combines the current run, today's five-verse progress, a small Oliva, and the current week's days. It draws on [Insight Timer's compact streak card](https://mobbin.com/screens/059e3d86-ddb6-498c-b0cc-33afba20b190?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp). Tapping anywhere on it opens Growth as a modal. Growth draws on [BitePal's large streak and calendar](https://mobbin.com/screens/c6961180-60fb-450b-88af-27755cdfd567?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp), without its share control, saver card or badge.

The compact card shows the streak and today's progress together beside a small Oliva, followed by five progress marks and the week row.

## Reading-day measurement

- The user's reading day is the current local calendar day, from midnight to midnight. An encounter is recorded when a verse slide in Lire or plan reading has been settled for 1.5 seconds, using F3's existing dwell signal. Scrubbing past a verse does not count.
- Five distinct canonical verse keys encountered in the same reading day qualify it. The two feeds combine toward five. The same key counts once per day, even across plans or translations. Rereading the key on a later day can count again.
- The day becomes qualified when the fifth distinct encounter is recorded. Opening the app, opening a reading screen, arriving at a plan's day-complete page, or manually marking a chapter read does not add encounters. The liturgical readings page on Aujourd'hui is outside this measurement because its text is not presented as settled verse slides.
- Later verse feeds, including random Bible verse cards, can contribute only when they use the same encounter rule and canonical verse keys.
- Persist the reading-day key at encounter time rather than recalculating it from a later device time zone. Keep the distinct keys needed for the day, up to five, plus the history of qualified day keys. Lifetime Bible progress cannot reconstruct this history and must not be used as a substitute.
- A current run is a sequence of qualified adjacent reading-day keys. If today is not yet qualified, show the run through yesterday; if yesterday is not qualified, show zero until today qualifies. There are no forgiven days or freezes. Keep the best run and total qualified days after a gap. Oliva's growth stage derives from total days and never moves backward.

## Aujourd'hui card

- First scrollable element below the native Aujourd'hui header, above the plan, daily readings and future verse-of-the-day cards. The card uses `bg.surface`, semantic text and accent tokens, and the app's normal card radius and spacing.
- Top: the streak in `uiTitle` and today's progress in secondary text beside a small image of Oliva's current growth stage (design-system §5.1). Frame the small image so the seed remains legible. At zero, show « 0 jour de suite » without any special message about a gap.
- Middle: five quiet short marks for the distinct encounters today. Before five, the progress text is « Aujourd’hui · {n} verset(s) sur 5 lu(s) », with proper French singular at one. At five, all marks are filled and the text becomes exactly « Un moment dans la Parole aujourd’hui ». The marks remain filled if more verses are read.
- Bottom: seven circles for the current Monday–Sunday week. Each unfinished day shows its weekday initial inside the circle; a qualified day shows a check instead. Qualified days are filled, future days are quiet, and today has a distinct outline until it qualifies. The current day changes at local midnight.
- The entire card is one button opening Growth. There is no nested reading button or share action. The existing active-plan card or resume control below remains the route into Scripture.
- Dynamic Type may stack Oliva below the streak text. The five marks and week circles stay distinguishable by shape and accessible labels. VoiceOver reads the current run, today's count or completed state, and « Voir ta croissance » as one card action.

## Growth page

- Presented modally from the Today card. The standard iOS close control is at the top right. Dismissing returns to the same Today scroll position.
- Hero: large current-run number and « jour(s) de suite » on the left, Oliva at her stage based on total reading days on the right. The shared `PlantGrowth` component (stage from `growthStage(totalDays)`) keeps the seed legible and has no separate accessibility announcement.
- A rounded `bg.surface` month calendar follows. It shows the displayed month, previous/next controls, weekday headings, dates, completed reading days, and today's distinct state. The user can browse past months; dates are informational and cannot be marked retroactively. Next-month navigation stops at the current month.
- Below the calendar, show total days in the Word, chapters finished, books finished, best run, and the milestone list. This content can scroll. There is no separate Oliva panel, saver card, saver badge, share button, or extra copy after a gap.
- All text uses the project's French voice and semantic design tokens. No loss effect plays when the run ends.

## States and checks

- First use and after a gap: zero-day run, zero to four of five verses today, empty or historical week circles, no gap-specific message. A gap does not change totals, best run or Oliva's stage.
- Before the fifth encounter: the Today card updates one mark and the count per distinct key. On the fifth: the card changes to the completed copy, today's week circle fills, and the run updates once. Further encounters do not increase the run again.
- Growth and Today derive from the same local history and update when either screen regains focus after reading. Both work offline. Corrupt or unavailable history shows the first-use state without changing the Bible's saved progress.
- Verify the five-verse threshold, rereads on another day, duplicate keys from both feeds, manual chapter marks, the local midnight boundary, a missed day, month navigation, time-zone changes and DST. Check small iPhones, large Dynamic Type, VoiceOver, light and dark modes, and reduced motion.
