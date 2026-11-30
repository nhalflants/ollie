---
title: Lamp — Brand Foundations
status: draft v1
updated: 2026-11-30
owner: product
read-when: Before writing any copy, making a product decision, or designing a feature. This is the "why" behind everything else.
related:
  - docs/brand/design-system.md
  - docs/product/features.md
  - docs/research/avatar-evaluation.md
---

# Lamp — Brand Foundations

> "Thy word is a lamp unto my feet, and a light unto my path." — Psalm 119:105

**Lamp** is the working title of an iOS app that lets people read the whole Bible one verse at a time, in a full-screen vertical feed, using the same thumb gesture they already use on TikTok and Instagram. The name is provisional; check trademark availability before launch.

This document covers four things:

1. [Why Lamp exists](#1-why-lamp-exists)
2. [What motivates people](#2-what-motivates-people)
3. [How Lamp treats people](#3-how-lamp-treats-people)
4. [Voice and tone](#4-voice-and-tone)

---

## 1. Why Lamp exists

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

- **North-star metric:** *days per week with at least one finished chapter* (a "Selah day"). Not minutes in the app.
- Supporting metrics: day-7 and day-30 retention, chapters finished per session, % of sessions ending on a Selah screen (natural stop) vs. app backgrounding mid-chapter, shares per 100 readers.
- Anti-metrics we watch and do **not** optimise: total session length, late-night sessions over 30 minutes, notification opens driven by loss-aversion copy.

---

## 2. What motivates people

### Who we serve

| Persona | Situation | What they want from Lamp | What would push them away |
|---|---|---|---|
| **The intender** (core) | Believes, owns a Bible, rarely opens it. Scrolls a lot. | A low-effort way to actually read. Proof they're making progress. | Guilt, long plans, walls of text. |
| **The new believer** | Recently came to faith or is curious. Doesn't know where to start. | A starting point, plain explanations, no jargon. | Insider language, feeling judged for not knowing. |
| **The phone-weary** | Wants to cut social media; may be anxious. | Something calm to reach for instead. | Another loud, manipulative feed. |
| **The group member** | Part of a youth group, small group or church. | Read alongside friends; something to discuss. | Public exposure, strangers, comparison. |
| **The gatekeeper** (influencer, not user) | Pastor, youth leader, parent. Recommends apps. | Reverence, sound content, privacy, no ads. | Gimmicks, AI speaking for God, cartoon holy figures. |

### Motivations we design for

| Motivation | What it looks like | How Lamp answers it |
|---|---|---|
| **Relief from guilt** | "I spend hours on my phone and never read the Bible." | The same gesture now counts for something. |
| **Manageability** | "The Bible is too big." | One verse per screen; every swipe is a finished step. |
| **Progress** | "Am I getting anywhere?" | Chapter progress thread, Selah screens, the olive tree. |
| **Curiosity** | "What does that actually mean?" | Context cards and the study sheet, one tap deep. |
| **Calm** | "I need to breathe." | Slow scenes, narration, Psalms paced slower, no noise. |
| **Belonging** (V1.1) | "Are others reading this too?" | Reading groups, shared grove, Amen counts. |
| **Identity** | "I want to be someone who knows Scripture." | Shareable verse cards, a growing tree, Year in the Word. |

### The psychology we use (and why it's legitimate here)

| Mechanism | Where it lives | Guardrail |
|---|---|---|
| Habit substitution (cue → routine → reward) | The feed itself | Never imitate dark patterns from the feeds we replace. |
| Chunking | One verse per screen | Long verses get smaller type, never split mid-sentence. |
| Variable reward | Scenes + context cards every ~8 verses | Rewards are always content (learning), never points or loot. |
| Goal gradient | Progress thread, chapter ring | Progress never resets or goes backwards. |
| Closure / Zeigarnik | Selah screen + "Up next" preview | "I'm done for today" always has equal visual weight. |
| Commitment & consistency | Daily Bread streak | Sabbath rest built in; no paid freezes; no loss-shaming. |
| Social proof (V1.1) | Amen counts, friends reading | Small private groups only; no public leaderboards. |

---

## 3. How Lamp treats people

These are commitments. Any feature, experiment or growth idea that breaks one of them is rejected, regardless of what it does to metrics.

1. **Grace, not guilt.** We never shame, threaten or punish. Missing a day pauses growth; it never undoes it. The olive tree never withers (Psalm 1:3).
2. **Scripture is always free.** The full text, the feed, context cards, Selah screens, streaks, sharing and widgets are free forever. Lamp+ pays for depth (study, audio, plans), never for access to the Word.
3. **Every chapter has an end.** The feed is endless only within a chapter. Each chapter closes with a Selah screen and a genuine invitation to stop.
4. **No ads. No tracking.** No third-party advertising SDKs, no cross-app tracking, no selling of data. Analytics are first-party, aggregate and minimal. Reading history stays on device unless the user opts into sync.
5. **No account required.** The app works fully without sign-in. Sign in with Apple is optional, for sync and (V1.1) groups.
6. **Honest AI.** AI-assisted study content is pre-generated, editorially reviewed, cites its sources and states its theological stance. AI **never** speaks in the first person as God, Jesus, or any biblical figure, and never gives pastoral or medical advice.
7. **Reverence in imagery.** We never depict God, Jesus, the Holy Spirit or angels. No mascots. Growth is shown through a symbol drawn from Scripture (the olive tree). See `docs/research/avatar-evaluation.md`.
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
| Selah | Gentle, reflective | "Take a breath. What stayed with you?" |
| Streak | Encouraging, never anxious | "23 days in the Word. Your tree is growing." |
| Missed days | Gracious | "Welcome back. Pick up where you left off." |
| Notifications | An invitation | "Psalm 23 is waiting for you." |
| Errors | Plain and helpful | "Couldn't load study notes. Check your connection and try again." |
| Paywall | Honest, no pressure | "Lamp+ adds deeper study and audio. Scripture stays free." |

### Copy rules

- Scripture is always quoted exactly from the selected translation, with its reference. Never paraphrase a verse in UI copy and present it as Scripture.
- Use sentence case for all UI text. Buttons are verbs: "Continue to Genesis 2", "Share", "Save".
- No exclamation marks except in genuine celebration (first Selah, milestones), and never more than one.
- No emoji in product copy. (Users may use them in reflections and groups.)
- Never use: "streak lost", "don't break your streak", "you're falling behind", "crush", "grind", "level up", "unlock" (for Scripture), "God wants you to…", "Jesus says to you…" in generated text.
- Prefer: "Selah", "Amen", "daily bread", "rest", "in the Word", "pick up where you left off".
- Refer to the user as "you". Refer to God with the translation's own conventions; in UI copy, "God" is enough.
- Address theological plurality: "Some traditions…", "Christians have understood this in different ways…".

### Vocabulary (product terms)

| Term | Meaning | Use in UI? |
|---|---|---|
| **Amen** | The verse reaction (replaces "like"). | Yes |
| **Selah** | The chapter-end pause screen. | Yes (with a one-time explainer: "A Hebrew word in the Psalms, likely a pause to reflect.") |
| **Daily bread** | The daily reading streak. | Yes |
| **Sabbath rest** | The automatic weekly rest day that keeps the streak. | Yes |
| **Scene** | A feed background matched to the text. | Internal only |
| **Context card** | A teaching card inserted between verses. | Internal; UI labels are the card type ("Word study", "Did you know"). |
| **Olive tree** | The growth symbol. | Yes ("your tree") |
| **Grove** (V1.1) | A group's shared view of members' trees. | Yes |
| **Lamp+** | The paid tier. | Yes |

### Language

- First bundled translation in the repo: **French, J. N. Darby (1885), public domain** (`jnd.json` at repo root). UI copy must be written so it localises cleanly into French and English at minimum.
- In French, use *tu* consistently: warm and current, matching the audience. *(Decided 2026-11-30: the app's UI copy is French first, to match the bundled Darby text.)*
