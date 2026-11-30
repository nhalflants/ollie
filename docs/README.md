# Lamp — Documentation index

Lamp (working title) is an iOS app for reading the Bible one verse at a time in a full-screen vertical feed. This folder holds everything decided so far. **Start here**, then open only the file you need.

## Map

| Path | What it is | Read it when |
|---|---|---|
| [`brand/foundations.md`](brand/foundations.md) | **Why the app exists**, who it serves, what motivates people, the commitments for how the app treats them, **voice & tone**, product vocabulary. | Before any product decision, feature idea or piece of copy. |
| [`brand/design-system.md`](brand/design-system.md) | **How the app looks, moves and sounds**: color tokens, scenes (feed backgrounds) and genre mapping, typography, layout, iconography, components, motion, haptics, sound, olive-tree illustration, accessibility, SwiftUI notes. | Before building or changing any screen, component, animation, haptic or sound. |
| [`product/features.md`](product/features.md) | **What the app does, screen by screen.** MVP features F1–F15 in detail (purpose, layout, behaviour, data, states, copy, analytics, acceptance criteria), post-MVP roadmap, open questions. | Before implementing, estimating or testing a feature. |
| [`research/scroll-the-bible-teardown.md`](research/scroll-the-bible-teardown.md) | Teardown of the reference app *Scroll The Bible*: facts, features, observed UI, psychology, weaknesses. | To understand where the concept comes from. |
| [`research/mobbin-references.md`](research/mobbin-references.md) | UI references from Mobbin (TikTok, Duolingo, Matter, Headspace, Finch…) with links, what was adopted and what was rejected. | When looking for the source of a pattern or more inspiration. |
| [`research/avatar-evaluation.md`](research/avatar-evaluation.md) | Should the app have an avatar/mascot? Risks in a religious context, scored options, decision (olive tree, no character). | Before proposing any character, persona or AI voice. |
| [`research/redesign-report/index.html`](research/redesign-report/index.html) | The original HTML report with interactive feed prototype and 8 phone mockups. Frames from the reference app's screen recording in `assets/frames/`. Also published as a private artifact: https://claude.ai/artifact/XA3B6aZXeB2sbr1T5T4y6N | To see what the key screens look like. |
| [`../data/jnd.json`](../data/jnd.json) | Bible text data: French J. N. Darby translation (public domain), 31,167 verses, `{meta, verses:[{code, book, chapter, verse, text}]}`. Canonical book codes (GEN…REV) used across all docs. | When working with Bible text, references or book codes. |

## Source of truth

When documents disagree, the higher one wins:

1. `brand/foundations.md` — principles and commitments (non-negotiable)
2. `brand/design-system.md` — visual, motion, sound
3. `product/features.md` — behaviour and scope
4. `research/*` — background only; never a spec. The HTML mockups illustrate intent; where they differ from the spec (e.g. Amen counts shown, Together tab present), the spec wins.

## Glossary

| Term | Meaning | Defined in |
|---|---|---|
| Verse feed / Read | The full-screen, one-verse-per-screen vertical feed | features F3 |
| Scene | A full-screen background matched to the genre or moment of the text | design-system §3 |
| Context card | A short teaching card inserted every 6–10 verses | features F4 |
| Study sheet | Bottom sheet with Simply / Original word / Context / Cross-refs | features F5 |
| Selah | The chapter-end pause screen | features F6 |
| Amen | The verse reaction (replaces "like") | features F3 |
| Daily bread | The daily reading streak, with built-in Sabbath rest | features F8 |
| Olive tree / Grove | The growth symbol; a group's shared view of trees (1.1) | design-system §11, features F8 |
| Selah day | A day with at least one finished chapter — the north-star metric | foundations §1 |
| Lamp+ | The paid tier (depth and audio; Scripture always free) | features F14 |
| Detour | Reading away from the resume point (from VOTD, search, chips) | features F3 |

## Conventions

- Book references use the 3-letter codes in `jnd.json` (e.g. `JHN.3.16`).
- Feature IDs (`F1`–`F15`) are stable; refer to them in tickets and commits.
- Every doc starts with YAML front matter: `title`, `status`, `updated`, `read-when`, `related`. Keep it current when editing.
- New documents go in the matching folder (`brand/`, `product/`, `research/`) and get a row in the map above.
