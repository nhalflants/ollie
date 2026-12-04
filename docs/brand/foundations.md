---
title: Oliva — Brand Foundations
status: draft v2
updated: 2026-12-04
owner: product
read-when: Before writing any copy, making a product decision, or designing a feature. This is the "why" behind everything else.
related:
  - docs/brand/design-system.md
  - docs/product/features.md
  - docs/research/avatar-evaluation.md
  - assets/images/oliva/            # character cutouts (design-system §11)
---

# Oliva — Brand Foundations

> "But I am like a green olive tree in the house of God: I trust in the mercy of God for ever and ever." — Psalm 52:8

**Oliva** is an iOS app that lets people read the whole Bible one verse at a time, in a full-screen vertical feed, using the same thumb gesture they already use on TikTok and Instagram. Its companion is **Oliva**, a small watercolor sprout that grows as you read (§5).

**Tagline:** *Grow in His Word.* (French proposal: *Grandis dans sa Parole.* — to validate with French readers.)

**Why the name:** *oliva* is Latin, Italian and Spanish for *olive*. The olive tree is Scripture's own picture of a life rooted in God: the tree planted by the rivers of water whose leaf does not wither (Psalm 1:3), the green olive tree in the house of God (Psalm 52:8), the branches grafted in (Romans 11:17). It is short, warm, works in French and English, and carries growth without guilt. *(Chosen 2026-11-30; trademark and App Store availability still to check, see features "Open questions".)*

This document covers five things:

1. [Why Oliva exists](#1-why-oliva-exists)
2. [What motivates people](#2-what-motivates-people)
3. [How Oliva treats people](#3-how-oliva-treats-people)
4. [Voice and tone](#4-voice-and-tone)
5. [Oliva, the character](#5-oliva-the-character)

---

## 1. Why Oliva exists

### The problem

- Many people want to read the Bible and don't. The usual reasons are that it feels long, old, hard to start, and hard to keep up.
- The same people spend a lot of time each day scrolling short-form feeds, and often feel bad about it afterwards.
- Classic Bible apps ask users to build a **new** habit (open a book, choose a plan, read a chapter). New habits are hard to build.

### The insight

Don't fight the scrolling habit — **redirect** it. Keep the cue (a spare minute, boredom, anxiety) and the action (a thumb flick). Change only what appears on screen. One link in an existing habit loop is far easier to change than a whole new loop.

### The proof

The reference app *Scroll The Bible* (see `docs/research/scroll-the-bible-teardown.md`) validated the format: #6 in US Books, 4.8★ from 22K ratings within a year, with reviews describing it as a way to stay off social media. Its execution is plain (every verse looks the same, chapters never end, ads and tracking), which leaves room for a better product.

### Mission

**Help people spend their scrolling minutes in Scripture, and leave them more rested, not more hooked.**

### What success looks like

- **North-star metric:** *reading days per week* — days with at least five distinct verses encountered in Lire or plan reading. Not minutes in the app.
- Supporting metrics: day-7 and day-30 retention, chapters finished per session, % of plan sessions ending on a day-complete page (natural stop) vs. app backgrounding mid-day, shares per 100 readers.
- Anti-metrics we watch and do **not** optimise: total session length, late-night sessions over 30 minutes, notification opens driven by loss-aversion copy.

---

## 2. What motivates people

### Who we serve

| Persona | Situation | What they want from Oliva | What would push them away |
|---|---|---|---|
| **The intender** (core) | Believes, owns a Bible, rarely opens it. Scrolls a lot. | A low-effort way to actually read. Proof they're making progress. | Guilt, long plans, walls of text. |
| **The new believer** | Recently came to faith or is curious. Doesn't know where to start. | A starting point, plain explanations, no jargon. | Insider language, feeling judged for not knowing. |
| **The phone-weary** | Wants to cut social media; may be anxious. | Something calm to reach for instead. | Another loud, manipulative feed. |
| **The group member** | Part of a youth group, small group or church. | Read alongside friends; something to discuss. | Public exposure, strangers, comparison. |
| **The gatekeeper** (influencer, not user) | Pastor, youth leader, parent. Recommends apps. | Reverence, sound content, privacy, no ads. | Gimmicks, AI speaking for God, cartoon holy figures. |

### Motivations we design for

| Motivation | What it looks like | How Oliva answers it |
|---|---|---|
| **Relief from guilt** | "I spend hours on my phone and never read the Bible." | The same gesture now counts for something. |
| **Manageability** | "The Bible is too big." | One verse per screen; every swipe is a finished step. |
| **Progress** | "Am I getting anywhere?" | Chapter progress thread, day-complete pages, Oliva growing from seed to young olive tree. |
| **Curiosity** | "What does that actually mean?" | Context cards and the study sheet, one tap deep. |
| **Calm** | "I need to breathe." | Slow scenes, narration, Psalms paced slower, no noise. |
| **Belonging** (V1.1) | "Are others reading this too?" | Reading groups, shared grove, like counts. |
| **Identity** | "I want to be someone who knows Scripture." | Shareable verse cards, Oliva growing with you, Year in the Word. |

### The psychology we use (and why it's legitimate here)

| Mechanism | Where it lives | Guardrail |
|---|---|---|
| Habit substitution (cue → routine → reward) | The feed itself | Never imitate dark patterns from the feeds we replace. |
| Chunking | One verse per screen | Long verses get smaller type, never split mid-sentence. |
| Variable reward | Scenes + context cards every ~8 verses | Rewards are always content (learning), never points or loot. |
| Goal gradient | Progress thread, chapter ring | Progress never resets or goes backwards. |
| Closure / Zeigarnik | Day-complete page at the end of a plan day + one-line «&nbsp;À suivre&nbsp;» teaser | Moving on is always a choice (a button, or in Lire a firm pull to the next chapter), never automatic; stopping is simply leaving, with no guilt copy. |
| Commitment & consistency | Daily Bread streak | Consecutive reading days; no freezes or loss-shaming. |
| Social proof (V1.1) | Like counts, friends reading | Small private groups only; no public leaderboards. |

---

## 3. How Oliva treats people

These are commitments. Any feature, experiment or growth idea that breaks one of them is rejected, regardless of what it does to metrics.

1. **Grace, not guilt.** We never shame, threaten or punish. Missing a day pauses growth; it never undoes it. Oliva never withers, wilts or looks sad because of you (Psalm 1:3).
2. **Scripture is always free.** The full text, the feed, context cards, day-complete pages, streaks, sharing and widgets are free forever. Oliva+ pays for depth (study, audio, plans), never for access to the Word.
3. **Every reading has an end.** A plan day closes with a day-complete page: a pause, Oliva's small celebration, and no pressure to go on. In Lire, moving to the next chapter always takes a deliberate pull; nothing auto-advances. *(Revised 2026-12-01: was "Every chapter has an end"; the chapter-end page now closes plan days only.)*
4. **No ads. No tracking.** No third-party advertising SDKs, no cross-app tracking, no selling of data. Analytics are first-party, aggregate and minimal. Reading history stays on device unless the user opts into sync.
5. **No account required.** The app works fully without sign-in. Sign in with Apple is optional, for sync and (V1.1) groups.
6. **Honest AI.** AI-assisted study content is pre-generated, editorially reviewed, cites its sources and states its theological stance. AI **never** speaks in the first person as God, Jesus, or any biblical figure, and never gives pastoral or medical advice.
7. **Reverence in imagery.** We never depict God, Jesus, the Holy Spirit, angels or biblical figures. The app has **one** character, Oliva — a young olive sprout, a creature of creation, never a holy figure, never a voice for God. Oliva stays off the verse feed so it never sits beside Scripture (§5). *(Revised 2026-11-30: was "No mascots"; see `docs/research/avatar-evaluation.md`.)*
8. **Ecumenical by default.** The UI makes no denominational claims. Where traditions differ on interpretation, study content says so plainly.
9. **Notifications invite.** One daily reminder at a time the user chose, opt-in, easy to turn off. Never more than one per day, never loss-framed.
10. **Accessible to all.** Dynamic Type up to AX5, VoiceOver for every control, Reduce Motion respected, narration for those who prefer listening, contrast AA minimum (AAA for scripture text).
11. **Safe for young users.** Age 4+ content. Groups are invite-only, no direct messaging with strangers, all community text moderated.

---

## 4. Voice and tone

### Voice in one line

**A wise, warm friend who knows Scripture well and never makes you feel small.**

### Voice traits

| Trait | We are | We are not |
|---|---|---|
| **Reverent** | Treat the text with weight. Let Scripture speak first. | Stiff, archaic, churchy. |
| **Warm** | Personal, kind, glad you came. | Saccharine, gushing, over-familiar. |
| **Plain** | Short sentences, everyday words, explain terms once. | Jargon ("hermeneutics", "soteriology") without explanation. |
| **Unhurried** | Calm pace, room to breathe, fewer words. | Urgent, hype, exclamation marks. |
| **Humble** | "Many readers understand this as…" | "This verse means…" as if settled for every tradition. |

### Tone by moment

| Moment | Tone | Example |
|---|---|---|
| Onboarding | Welcoming, light | "Welcome. Let's start with one verse." |
| Feed chrome | Almost silent | "Genesis 1 · 3 of 31" |
| Study sheet | Clear, teacherly, humble | "Many scholars read *rāpâ* as 'let go'." |
| Day complete | Gentle, reflective | «&nbsp;Prends le temps de respirer. Qu’est-ce qui t’a marqué dans cette lecture ?&nbsp;» |
| Streak | Encouraging, never anxious | "23 days in the Word. Oliva is growing." |
| Missed days | Gracious | "Welcome back. Pick up where you left off." |
| Notifications | An invitation | "Psalm 23 is waiting for you." |
| Errors | Plain and helpful | "Couldn't load study notes. Check your connection and try again." |
| Paywall | Honest, no pressure | "Oliva+ adds deeper study and audio. Scripture stays free." |

### Copy rules

- Scripture is always quoted exactly from the selected translation, with its reference. Never paraphrase a verse in UI copy and present it as Scripture.
- Use sentence case for all UI text. Buttons are verbs: "Continue to Genesis 2", "Share", "Save".
- No exclamation marks except in genuine celebration (first finished chapter, milestones), and never more than one.
- No emoji in product copy. (Users may use them in reflections and groups.)
- Never use: "streak lost", "don't break your streak", "you're falling behind", "crush", "grind", "level up", "unlock" (for Scripture), "God wants you to…", "Jesus says to you…" in generated text.
- Prefer: "daily bread", "rest", "in the Word", "pick up where you left off".
- Refer to the user as "you". Refer to God with the translation's own conventions; in UI copy, "God" is enough.
- Address theological plurality: "Some traditions…", "Christians have understood this in different ways…".

### Vocabulary (product terms)

| Term | Meaning | Use in UI? |
|---|---|---|
| **Like** | The verse reaction; labelled «&nbsp;J'aime&nbsp;» in the UI. | Yes |
| **Daily bread** | The daily reading streak. | Labelled « Ta série » in the French UI |
| **Scene** | A feed background matched to the text. | Internal only |
| **Context card** | A teaching card inserted between verses. | Internal; UI labels are the card type ("Word study", "Did you know"). |
| **Oliva** | The app, and its sprout companion that grows into a young olive tree. | Yes ("Oliva") |
| **Olive tree** | What Oliva grows into; the Psalm 1:3 image. | Yes, in milestone copy |
| **Grove** (V1.1) | A group's shared view of members' Olivas side by side. | Yes |
| **Oliva+** | The paid tier. | Yes |

### Language

- First bundled translation in the repo: **French, J. N. Darby (1885), public domain** (`jnd.json` at repo root). UI copy must be written so it localises cleanly into French and English at minimum.
- In French, use *tu* consistently: warm and current, matching the audience. *(Decided 2026-11-30: the app's UI copy is French first, to match the bundled Darby text.)*

---

## 5. Oliva, the character

Oliva is a small watercolor sprout: a pale-yellow bulb with a little face, three expressive leaves, two leaf-arms, and a patch of soil as its base. It is the app's companion and the visual heart of the brand. Art direction: `docs/brand/assets/oliva-art-direction.webp`; reusable cutouts and visual rules: design-system §11.

### Who Oliva is

| Trait | Shows as | Never |
|---|---|---|
| **Gentle** | Soft poses, slow sway, closed-eye smiles. | Loud, frantic, slapstick. |
| **Glad you came** | Opens its leaves when you arrive or finish a chapter. | Needy, clingy, "I missed you!" pressure. |
| **Curious** | Tilts toward new things (first context card, a new book). | Know-it-all. |
| **Rooted** | Always in its soil, always growing, never going backwards. | Wilting, dying, uprooted. |

### What Oliva does and doesn't do

- **Oliva shows; it doesn't speak.** No speech bubbles, no first-person lines, no chat. Copy stays in the app's own voice (§4) and Oliva illustrates the moment. This keeps clear of the "AI persona" risk and of anyone mistaking Oliva for a spiritual voice.
- **Oliva never appears on a verse slide** or over Scripture text, so it can't clash with grief, judgment or the cross. It lives around the reading, not inside it.
- **Oliva is never sad because of the user.** Missed days, broken runs or skipped chapters never change its mood. "A bit sad" is reserved for the app's own failures (offline, an error) — empathy, not blame.
- **Oliva is not a pet to feed.** It grows from reading, it never gets hungry, sick or lonely.
- **An Oliva for every seed planted.** Each step or commitment the reader makes in growing in faith is like planting a seed, so several Olivas can grow at once: the reader's own (total reading days) and one per reading plan. They all share the same growth paintings, seed to grown (design-system §5.1). Still no costumes, seasonal skins or merch-style variants in MVP; Oliva is a symbol, not a collectible.

### Where Oliva appears

| Moment | Expression / pose | Asset |
|---|---|---|
| Onboarding, welcome | Happy (front) | `oliva-hero.png` |
| Today streak card, Growth screen (F8) | Current growth stage | `oliva-growth-*.png` |
| Plan card, plan sheet, plan artwork fallback, final day of a plan (F16) | The plan's growth stage (grown when finished) | `oliva-growth-*.png` |
| First chapter, milestones (the day-complete page uses the celebration sprite) | Excited / celebrating | `oliva-excited.png`, `oliva-well-done.png` |
| First context card, new book | Curious | `oliva-curious.png` |
| "I'm done for today", night, rest day | Peaceful | `oliva-peaceful.png` |
| Empty states (no saved verses, no search results) | Thoughtful | `oliva-thoughtful.png` |
| Offline, error | A bit sad | `oliva-sad.png` |
| App icon, splash, store | Front view | `oliva-view-front.png` (to redraw at icon resolution) |

Never in: the verse feed, the study sheet, share cards of Scripture, notifications text.
