---
title: Research — Scroll The Bible teardown
status: research (background, not spec)
updated: 2026-11-30
sources:
  - App Store listing https://apps.apple.com/us/app/scroll-the-bible/id6756558351 (read 2026-11-30)
  - User-supplied screen recording (12 s), frames in docs/research/redesign-report/assets/frames/
read-when: To understand the reference app Lamp is inspired by, why its format works, and where it falls short.
related:
  - docs/research/mobbin-references.md
  - docs/research/avatar-evaluation.md
  - docs/research/redesign-report/index.html
---

# Scroll The Bible — teardown

## 1. Facts

| Item           | Detail                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Developer      | Gabriel Jacobson (seller JCBSN LLC). Also publishes _Bible Word Study_.                                                                                                        |
| Store position | #6 Books (US, free) · 4.8★ from 22K ratings · age 4+ · contains ads                                                                                                            |
| Released       | First listed version 1.02 on 2025-12-21; current 1.27 (Nov 2026)                                                                                                               |
| Platforms      | iPhone, iPad (iOS 17+), Mac (M1+), Vision Pro                                                                                                                                  |
| Languages      | English, Spanish                                                                                                                                                               |
| Size           | 143.3 MB                                                                                                                                                                       |
| Pitch          | Read the Bible one verse at a time in a social-media-style feed, as a replacement for doomscrolling; "the Bible app for the generation that grew up scrolling"                 |
| Monetisation   | Free + trial; premium unlocks deeper study. **8 IAP price points**: yearly $5.99 / $19.99 / $29.99 / $39.99 (×2), monthly $4.99 / $9.99, and a $29.99 item (possibly one-time) |
| Privacy label  | Purchases, identifiers and usage data **used to track you**; data used for third-party advertising, developer marketing and analytics                                          |

## 2. Feature inventory

- **Feed:** full-screen vertical scroll through every book and chapter, one verse per screen. Like, comment, share.
- **Tap a verse for:** Deep Study (meaning, context, application) · Original Language (Greek/Hebrew/Aramaic) · Explain It Easier · Related Verses.
- **Discover:** feed of random verses, each with 8 sections (historical context, original language, life in biblical times, did you know, theological significance, cross-references, apply it, explore in Scripture). Redesigned in 1.27.
- **Search:** any word or verse; Basic or Advanced study.
- **Habit:** Verse of the Day, daily devotionals, reading plans (Bible in a year, Gospels, 10-minute habit), books checked off, lock- and home-screen widgets, auto-scroll.
- **Other:** side-by-side translation comparison, multiple translations, copy studies, tap-to-jump cross-references, Saved tab, Community tab, monthly donation vote for a ministry, dark mode, in-app support, Liquid Glass redesign.

## 3. Observed UI (from the screen recording)

1. One verse centered in a serif on plain white; reference in small grey type below.
2. A crown-of-thorns "Study Verse" button above **every** verse — identical icon on every screen.
3. Right rail copied from TikTok: heart, comment, send. **No counts.** Heart turns red when tapped — the only visual reward.
4. Left verse scrubber (1–31): drag to jump; the number enlarges while dragging. Small and low contrast.
5. Top bar: grid, favourites, translation pill (KJV), bookmark, chapter picker ("Genesis 1 ▾").
6. Liquid Glass tab bar: Community, Discover, Home, The Bible.
7. Snap paging with a slow ease.

## 4. Why it works (psychology)

| Mechanism                     | Explanation                                                                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Habit substitution**        | Cue (boredom, spare minute, anxiety) and routine (thumb flick) unchanged; only the content changes. Changing one link of a habit loop is far easier than building a new loop. |
| **Guilt converted to virtue** | Scrolling usually brings guilt; here it becomes a source of pride. Identity framing: "for the generation that grew up scrolling".                                             |
| **Chunking**                  | ~31,000 verses feel manageable one at a time. Reviewers call it "less overwhelming". Each swipe is a small finished task.                                                     |
| **Zero learning curve**       | Familiar TikTok affordances; no onboarding friction; feels current rather than churchy.                                                                                       |
| **Depth on demand**           | Light readers swipe, curious readers tap into study. The paywall sits on depth, not on Scripture.                                                                             |
| **Visible progress**          | Scrubber, books ticked off and plans create a goal gradient — people speed up near a visible finish line.                                                                     |

User reviews (paraphrased) confirm: consistency improved, faster study (30 → 5 minutes), used during anxious moments instead of social media, likes small daily portions and progress tracking.

## 5. Weaknesses (the opportunity)

| Severity | Gap                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Critical | **No novelty.** Every screen is identical; variable reward — what keeps feeds engaging — is missing. |
| Critical | **No natural ending.** Chapters run on with no closure, reflection or stopping point.                |
| High     | **Narrative is flattened.** Story, poetry, law and letters all look the same.                        |
| High     | **Trust.** Ads, tracking and 8 overlapping prices sit badly with a faith audience.                   |
| Medium   | **Hidden social presence.** No counts, no friends: no sense of reading together.                     |
| Medium   | **Unsourced AI study content.** No sources or stated tradition.                                      |
| Low      | Sacred symbol (crown of thorns) used as a UI button.                                                 |

## 6. Implications for Oliva

These became product decisions in `docs/product/features.md` and principles in `docs/brand/foundations.md`:

- Scenes per genre + context cards → novelty (F3, F4).
- A chapter-end page at each chapter end → closure and a real stopping point (F6).
- No ads, no tracking, one subscription family, Scripture always free (F14, F15).
- Sources and stance on every study note (F5).
- Presence and counts within small private groups (1.1).
- No religious symbols as buttons (design-system §6).
