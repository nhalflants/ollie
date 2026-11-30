---
title: Research — Avatar evaluation
status: revised 2026-11-30 (summary in docs/brand/foundations.md §3 rule 7 and §5)
updated: 2026-11-30
decision: "One character, Oliva: a watercolor olive sprout with a face, kept off the verse feed and never sad about the user. Replaces the earlier no-character decision. Personal profile avatars allowed for community features."
read-when: Before proposing any mascot, character, persona, AI voice or depiction in the app.
related:
  - docs/brand/foundations.md
  - docs/brand/design-system.md # §11 olive tree specification
  - docs/product/features.md # F8 Daily bread and the olive tree
---

# Should Oliva have an avatar?

> **Revision, 2026-11-30.** The app is now named **Oliva**, and its companion is a character: Oliva, a soft watercolor olive sprout with a little face, expressive leaves and a patch of soil. This reverses the "keep the psychology, drop the face" decision below. The risks listed here still hold, so the character comes with guardrails: it is a plant from creation, never a holy figure; it shows, it doesn't speak; it never appears on a verse slide; it never looks sad about missed days; it never wilts. The original analysis is kept below for context.

## Question

Companion characters lift retention in habit apps (Duolingo's owl, Finch's bird, Alan's bear) because users feel responsible for something that grows. Is that appropriate in a Bible app?

## Risks specific to a religious context

| Risk                   | Detail                                                                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Theology of images** | Many traditions are wary of images of God. Reformed and many evangelical churches read the second commandment strictly; Orthodox iconography follows strict canons. A cartoon Jesus or an animated dove would offend a large part of the audience. |
| **AI persona**         | Chatbots that speak _as_ Jesus or a biblical figure have drawn public criticism from church leaders. An AI voice that seems to speak for God would cost Lamp the recommendations of pastors and youth leaders — its main growth channel.           |
| **Guilt**              | "Feed your pet or it gets sad" turns Scripture into a duty under threat. Spiritually that is legalism, the opposite of grace — and the exact anxiety users are trying to escape.                                                                   |
| **Tone**               | A cute mascot beside verses about crucifixion, grief or judgment creates jarring moments that can't be controlled across ~31,000 verses.                                                                                                           |
| **Audience**           | Gen Z enjoys playful design, but parents, pastors and group leaders decide which app a group uses; they need to see reverence.                                                                                                                     |

## Options scored

| Option                                                         | Theological risk | Guilt risk | Engagement lift | Fits all denominations | Verdict         |
| -------------------------------------------------------------- | ---------------- | ---------- | --------------- | ---------------------- | --------------- |
| AI Jesus / biblical-figure persona                             | Severe           | Medium     | High at first   | No                     | **Never**       |
| Depicted holy figures as avatars (cartoon Jesus, angels, dove) | High             | Low        | Medium          | No                     | **Avoid**       |
| Cute mascot or pet (lamb, owl-style)                           | Medium           | High       | High            | Partly                 | **Avoid**       |
| Personal profile avatar (photo/initials in groups)             | None             | None       | Medium (social) | Yes                    | **Yes**         |
| Living symbol: olive tree (Psalm 1:3)                          | None             | Low        | High            | Yes                    | **Recommended** |
| Lamp that brightens (Psalm 119:105)                            | None             | Low        | Medium          | Yes                    | Alternative     |

## Decision

Keep the psychology of a companion (something grows because of you) and drop the face.

Psalm 1 describes the one who meditates on Scripture "day and night" as "a tree planted by the rivers of water… his leaf also shall not wither." The metaphor comes from Scripture itself, so no tradition objects, and the verse rules out the guilt mechanic: **the tree never withers.** Missed days pause growth; they never undo it.

- Each finished chapter adds a leaf, each finished book a branch; olives appear from 100 days.
- In groups (1.1), members' trees stand together in a shared **grove** — social presence without faces.
- Profile avatars (photo or initials) are fine for community features.

## Hard lines

- Never draw God, Jesus, the Holy Spirit or angels.
- Never give AI a first-person divine or biblical voice.
- Never let the symbol look sad, sick or dying because of missed days.
- Never use sacred symbols (cross, crown of thorns, dove, praying hands) as UI controls.
