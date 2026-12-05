---
title: Oliva — Product Features
status: draft v1
updated: 2026-12-05
owner: product
read-when: Before implementing, estimating or testing any feature. Describes what the app does, screen by screen. MVP is specified in detail; post-MVP is a roadmap for discussion.
related:
  - docs/brand/foundations.md     # principles every feature must respect
  - docs/brand/design-system.md   # components, motion, haptics, sound referenced below
  - docs/research/redesign-report/index.html   # mockups of the key screens
---

# Oliva — Product Features

Contents

- [0. Scope and release plan](#0-scope-and-release-plan)
- [1. Information architecture](#1-information-architecture)
- **MVP features**
  - [F1 Onboarding](#f1-onboarding)
  - [F2 Today](#f2-today)
  - [F3 Read — the verse feed](#f3-read--the-verse-feed)
  - [F4 Context cards](#f4-context-cards)
  - [F5 Study sheet](#f5-study-sheet)
  - [F6 Day complete (plans)](#f6-day-complete-plans)
  - [F7 Chapter picker and reading map](#f7-chapter-picker-and-reading-map)
  - [F8 Daily bread and the olive tree](#f8-daily-bread-and-the-olive-tree)
  - [F9 Discover — search, start here, saved](#f9-discover--search-start-here-saved)
  - [F10 Share cards](#f10-share-cards)
  - [F11 Translations and language](#f11-translations-and-language)
  - [F12 Notifications and widgets](#f12-notifications-and-widgets)
  - [F13 Settings](#f13-settings)
  - [F14 Oliva+ (paywall)](#f14-oliva-paywall)
  - [F15 Data, offline, privacy and analytics](#f15-data-offline-privacy-and-analytics)
- **1.1 features**
  - [F16 Reading plans](#f16-reading-plans)
- [Post-MVP roadmap](#post-mvp-roadmap)
- [Open questions](#open-questions)

Each MVP feature follows the same template: **Purpose · Entry points · Layout · Behaviour · Content & data · States · Copy · Analytics · Acceptance criteria**. Component names (e.g. `VerseSlide`) refer to `docs/brand/design-system.md` §7.

---

## 0. Scope and release plan

| Release | Theme | Contents |
|---|---|---|
| **MVP (1.0)** | Beat the reference app on its own feed | F1–F15 below. Single-player, offline-first, no account needed. |
| **1.1** | Together | Reading groups, grove, like counts and presence, audio narration + auto-scroll, reading plans (incl. seasonal), ambient soundscapes. |
| **1.2** | Differentiate | Doomscroll prompt (Screen Time API), prayer wall, Year in the Word, more translations and languages. |
| **Later** | Expand | iPad, Apple Watch, CarPlay audio, Android, family mode, church partners. |

**MVP success criteria** (measured over the first 8 weeks):
- Day-7 retention ≥ 35%, day-30 ≥ 18%.
- ≥ 3 reading days per week for retained users (north-star, see foundations §1).
- ≥ 60% of plan sessions that finish a day end on the day-complete page rather than backgrounding mid-day.
- Novelty test (see F3): feed with scenes + context cards beats a plain-feed control on chapters finished per session.

---

## 1. Information architecture

```
Tab bar (floating glass)
├── Today            F2   — daily home, entry to growth (F8)
├── Read             F3   — the verse feed (default tab after onboarding)
│    ├── Context cards     F4 (inline in feed)
│    ├── Study sheet       F5 (long-press)
│    ├── Chapter picker    F7 (top bar)
│    └── Share sheet       F10 (rail)
└── Discover         F9   — search, start here, saved

Root stack (over the tabs)
├── Plan sheet       F16  — /plan/[id], form sheet
└── Plan reading     F16  — /plan/[id]/read, full screen: the verse feed over day d's passages
     └── Day complete  F6 (end of the day's reading)
Modal / pushed
├── Onboarding       F1   (first launch only)
├── Growth           F8   (from Today)
├── Settings         F13  (from Today, gear)
└── Oliva+            F14  (from locked study chips, Settings)
Outside the app
└── Widgets + notification  F12
```

- **Default launch tab:** Read, resumed at the last verse. Exception: on the first launch of the day, open Today if the user enabled "Start my day on Today" (Settings, default off).
- **State restoration:** the app always reopens at the exact verse and scroll position; Study sheet and the day-complete page are not restored (the verse is).
- The 1.1 **Together** tab is added to the right of Discover.

---

## F1 Onboarding

**Purpose:** get a new user to their first verse in under 30 seconds, learn why they came, and set one gentle daily cue. No account.

**Entry points:** first launch only. Can be replayed from Settings → "Replay welcome".

**Screens (5 steps, progress dots at top, "Skip" on steps 2–5):**

1. **Welcome** — `cosmos` scene, app mark, Genesis 1:1 fades in as a live `VerseSlide` preview. Headline (`display.m`): "Scripture, one verse at a time." Button: "Begin".
2. **Why are you here?** — multi-select chips (max 3): "I want to read the Bible regularly" · "I'm new to faith" · "I want less social media" · "I want to understand it better" · "I'm looking for peace". Used to personalise Start-here suggestions and notification copy; stored on device.
3. **Choose your Bible** — language + translation list (F11). Default pre-selected from device language. Each row shows the translation name, year, and a one-line sample (John 3:16).
4. **Where to start** — 3 recommended cards based on step 2, e.g. "Gospel of John · 21 chapters · meet Jesus", "Psalms · prayers for every feeling", "Genesis · the beginning". Plus "Start at the very beginning" and "Choose a book…". Selecting a card sets the resume point.
5. **A daily moment** — time picker (default 08:00) for one daily reminder; "Remind me" triggers the iOS notification permission prompt; "Not now" skips. Small text: "One gentle reminder a day. Never more."

Then: transition into Read at the chosen verse, with a one-time coach overlay (3 hints, each dismissed by doing it): "Swipe up for the next verse" · "Double-tap to like a verse" · "Press and hold to understand a verse".

**Behaviour:**
- Skipping any step uses defaults (device language translation, start at John 1, no reminder).
- No sign-in screen. Sign in with Apple is offered later, only in Settings or when a feature needs it (1.1 groups).
- No paywall during onboarding. The first Oliva+ offer can appear no earlier than the 3rd finished chapter (F14).

**States:** offline is fine (all onboarding content is bundled).

**Copy:** see foundations §4 ("Welcome. Let's start with one verse.").

**Analytics:** `onboarding_step_viewed{step}`, `onboarding_reason_selected{reasons[]}`, `onboarding_translation_selected{id}`, `onboarding_start_point{book,chapter}`, `notification_permission_result{granted}`, `onboarding_completed{duration_s,skipped_steps}`.

**Acceptance criteria:**
- [ ] A user who taps "Begin" then "Skip" reaches a verse in ≤ 2 taps.
- [ ] Median time from first launch to first verse < 30 s in testing.
- [ ] Coach hints never reappear once each gesture has been performed.
- [ ] Denying notification permission shows no error and no repeated prompt.

---

## F2 Today

**Purpose:** a calm daily home: your reading habit first, then today's verse and where you left off. It scrolls when the cards or text need space.

**Entry points:** Today tab; tapping the daily notification (opens Today, then the verse of the day on tap).

**Layout (top → bottom), `bg.app`:**
1. **Native header** — Aujourd'hui title, date + liturgical season when relevant (`ui.caption`), gear → Settings (F13). No large greeting or separate Oliva; the habit card is the first content below the header.
2. **Daily bread card** (F8) — the main element at the top: « {n} jours de suite » and today's verse progress beside a small Oliva at the current growth stage; five quiet marks fill as verses count. After the fifth distinct verse, the progress text becomes « Un moment dans la Parole aujourd’hui ». A seven-day row sits at the bottom: weekday initials inside unfinished circles become checks when the day qualifies. The whole card opens Growth; there is no special message after a gap. Design: `docs/superpowers/specs/2026-12-04-streak-card-design.md`.
3. **Verse of the day card** — scene-backed card (scene of that verse), verse in EB Garamond 17, reference. Tap → opens Read at that verse in a **detour** (a "Back to {resume point}" pill appears in Read). Long-press → share card (F10).
4. **Continue reading** — "{Book} {Ch} · verse {v} of {n}" + `ProgressRing` (mini). Tap → Read at resume point.
5. *(1.1)* **Plan card** (built, F16) — shown when a plan is active: the active plan with the newest `updatedAt`, as an `ActivePlanCard` (the same card as Découvrir's « En cours » shelf). Eyebrow « JOUR 5 SUR 21 », plan title, next chapter and « · 5 min », progress bar, the plan's Oliva (64 pt; stacked under the text at large Dynamic Type sizes) and « Continuer », which opens plan reading (`/plan/[id]/read`) directly; tapping the card itself opens the plan sheet. Below it, « 1 autre plan » / « N autres plans » switches to Découvrir. No card, and no nudge to start one, when no plan is active. While it shows, « Reprendre la lecture » is the secondary button (one primary per screen). The Group card comes with reading groups.

**Behaviour:**
- Verse of the day is the same for all users on a given date (editorial calendar, 366 entries, follows church seasons: Advent, Christmas, Lent, Holy Week, Easter, Pentecost). Bundled, so it works offline.
- If the user hasn't read today, the Continue card's subtitle reads "Pick up where you left off" — never "You haven't read today".

**States:** first day (no history): Continue card shows the start point from onboarding; the streak card shows zero days, zero of five verses and only today outlined in the week row.

**Daily readings (built):** between the plan card and « Reprendre la lecture », a compact card shows « Lectures du jour », the readings' date and the first reading, second reading when present, and Gospel. Each label sits beside its French reference; large Dynamic Type stacks labels above references. No calendar tile or gold bars. The whole card opens one scrollable readings page, with one subtle chevron in the header; the rows are informational. Unavailable readings are muted; when none can open, the card has no action or chevron. Loading or a failed fetch shows no card. Yesterday's and tomorrow's readings name their actual date. The daily-readings spec defines date handling, fetching and the page: `docs/superpowers/specs/2026-12-03-daily-readings-design.md`. Today may scroll to accommodate the cards and larger text.

**Analytics:** `today_viewed`, `votd_opened`, `votd_shared`, `continue_tapped`, `growth_opened_from_today`.

**Acceptance criteria:**
- [ ] Today allows scrolling when the plan and daily-readings cards or larger text need more space.
- [ ] Verse of the day renders offline and changes at local midnight.
- [ ] Opening VOTD from Today and swiping back via the pill returns to the exact previous resume verse.

---

## F3 Read — the verse feed

**Purpose:** the core experience. The whole Bible as a full-screen vertical feed, one verse per screen, on scenes that follow the text.

**Entry points:** Read tab (default), Continue card, VOTD, search results, reference chips, widgets, deep links (`oliva://read/JHN.3.16`), and **plan reading** (F16), which shows the same feed over a plan day's passages. The feed is one component (`VerseFeed`) driven by a reading session: Lire's session covers the whole bundled Bible; a plan's covers day *d* and ends on the day-complete page (F6). Spec: `docs/superpowers/specs/2026-12-01-plan-reading-design.md`.

**Layout:** see design-system §5.2. `VerseSlide` stack · `TopBar` (book pill "Genèse 3", position pill) · `ProgressThread` (left) · `ActionRail` (right: J'aime, Reflect, Share, Study) · `TabBar`.

**Behaviour:**

| Gesture / control | Result |
|---|---|
| Swipe up / down | Next / previous slide, snap paging (`spring.page`), selection haptic on settle (toggleable) |
| Double-tap verse | Toggle like (saved privately in MVP); heart fills red with a small `spring.pop` + soft haptic |
| Long-press verse (0.35 s) | Opens Study sheet (F5) |
| Single tap verse | Toggle chrome (hide/show top bar, rail, thread, tab bar) |
| Tap **J'aime** | Same as double-tap |
| Tap **Reflect** | Opens a small sheet with a text field: "What stays with you?" Saves a private reflection on this verse (Discover → Saved). In 1.1 this becomes comments within groups. |
| Tap **Share** | Share card editor (F10) |
| Tap **Study** | Study sheet (F5) |
| Drag **ProgressThread** | Scrub within chapter with verse preview bubble |
| Tap book pill | Book picker (F7): pick a book, then a chapter, and Lire reopens on that chapter. In plan reading the chapter label is static, with no picker chevron or chapter selection. |
| Firm pull up on the last verse of a chapter | «&nbsp;On continue avec&nbsp;» title card → the next chapter's verse 1, across bundled books (Genèse 50 → Jean 1). A light pull or a flick bounces; the last bundled chapter only bounces. In plan reading, the day's last verse leads to the day-complete page (F6) with a normal swipe. *(Changed 2026-12-01: Lire no longer has a chapter-end page.)* |
| Firm pull down on the first verse of a chapter | «&nbsp;Retour à&nbsp;» title card → the last verse of the previous chapter (in plan reading, only within the day) |

**Feed composition (per chapter):**
`[v1][v2][v3] … [context card] … [vN]` (plan reading adds `[day complete]` after the day's last verse)
- The feed holds **one chapter at a time**. Changing chapter fades the feed out behind a title card, swaps the chapter while hidden, and fades back in (design-system §8.2).
- Context cards inserted per F4 rules.
- Scenes resolved per design-system §3 (verse override → chapter override → book default), cross-fading on change. **Parked:** the feed currently uses the color mode's background (design-system §3).
- Book transitions: after a book's last chapter, a **Book intro slide** for the next book: book name (`display.l`), one-line summary, genre, chapter count, approximate reading time.

**Reading progress rules:**
- A verse counts as **read** when its slide has been settled on screen ≥ 1.5 s (or passed by scrubbing does *not* count).
- A chapter counts as **finished** when **all** of its verses (every verse with text) are read. *(Changed 2026-11-30; previously "≥ 80% read and the chapter end reached".)* This rule counts for chapter progress, the future reading map (F7) and chapters-finished statistics; the reading-day metric uses F8's five-verse rule. A plan day completed on its day-complete page also marks its assigned verses read (F16); a partial chapter stays unfinished until all its verses are read.
- Reading in Lire **never** counts toward a reading plan (F16).
- Progress is stored per verse on device: per chapter, the ids of the verses read (`"EST.4" → ["1", "17a"]`). Likes are stored as verse key → the time it was liked. Verse keys are shared by every version, so progress, likes and the resume point survive a version switch; a chapter is finished in a version when every verse that version has is read (spec 2026-12-02-bible-database-design).

**Pacing:**
- Poetry books (`dusk` scene) get a 10% slower reveal and slightly larger line height (+2 pt), to slow the thumb.
- **Pause nudge:** after 40 consecutive minutes in the feed, show one gentle full-screen slide: "You've been reading for a while. Take a breath?" with "Keep reading" and "Pause here" (equal weight). Once per session.

**Implementation status (2026-11-30, Genesis only):**
- Built: paging feed on the light/dark background (scenes parked), one Dynamic Type verse size with internal scroll for long verses, verse reveal, top bar, progress thread with scrub preview, action rail (J'aime works; Reflect/Share/Study are visual only), double-tap to like + heart animation + haptic, tap to hide chrome (incl. tab bar), 1.5 s read rule, resume point, one chapter per feed with the «&nbsp;On continue avec&nbsp;» / «&nbsp;Retour à&nbsp;» title cards, reading across every book of the version (66 in JND), the shared session-driven `VerseFeed` used by Lire and plan reading.
- Built 2026-12-03/04: the book pill opens the book picker sheet, and picking a chapter reopens Lire there (F7).
- Not yet: the selection haptic on verse settle and its "Feel each verse" setting (removed for now; returns with Settings, F13), context cards (F4), the Book intro slide, study sheet (F5), Reflect sheet, share (F10), pause nudge, detour mode, highlighted words, scenes, VoiceOver "Verses" rotor, deep links.

**Content & data:**
- Bible text from a bundled read-only SQLite file, `assets/bible/bible.db` (see F11), queried one chapter at a time. Built by `scripts/build-bible-db.mjs` from `data/jnd.json` (French J. N. Darby, 31,167 verses) and `data/aelf.json`.
- Scene mapping: book defaults (design-system §3.2) + `scenes.json` overrides.
- Highlighted words: `highlights.json` (editorial; max 2 words per verse; optional; MVP target ≈ 1,000 key verses).

**States:**
- Very long verse → internal scroll (design-system §7.1).
- Empty verse in source (some versifications) → skip the slide, keep numbering.
- Detour mode (from VOTD/search/chip) → "Back to {resume}" pill under the top bar for the whole detour; reading during a detour **does** count as progress but does not move the main resume point unless the user taps "Continue from here".

**Experiment (novelty test, launch week):** 50/50 split — A: scenes + context cards; B: single `ink` scene, no context cards. Primary metric: chapters finished per session; secondary: day-7 retention.

**Analytics:** `verse_viewed{ref,scene}` (sampled 10%), `like_toggled{ref,on}`, `reflect_saved{ref,len}`, `chrome_toggled`, `scrub_used`, `chapter_finished{ref,duration_s,verses_read}`, `pause_nudge_shown/choice`, `detour_started{source}`.

**Acceptance criteria:**
- [ ] Paging holds 60 fps on iPhone 12 and newer; scene cross-fade never drops frames below 55 fps.
- [ ] Cold launch to resumed verse < 1.0 s on iPhone 13 (text is local).
- [ ] Works fully offline (text, scenes, context cards, highlights).
- [ ] VoiceOver: "Verses" rotor moves between verses; each slide reads text + reference.
- [ ] Resume point survives app kill, OS update and translation switch (mapped by book/chapter/verse).

---

## F4 Context cards

**Purpose:** variable reward that teaches. Short, beautiful cards between verses that make the next swipe worth it.

**Entry points:** inline in the feed (F3).

**Layout:** `ContextCard` on `parchment` scene (design-system §7.2).

**Card types and content spec:**

| Type | Eyebrow | Body | Example |
|---|---|---|---|
| `wordStudy` | "WORD STUDY · HEBREW/GREEK" | Original word (script + transliteration + gloss), 2–3 sentences, 1–3 refs | Gen 1:3 — אוֹר *’ôr*, light |
| `didYouKnow` | "DID YOU KNOW · {BOOK CH}" | Title + 2–3 sentences | "Jesus wept" is the shortest verse in most English Bibles |
| `context` | "CONTEXT · HISTORY / CULTURE" | 2–4 sentences on customs, places, politics | What a shepherd's rod and staff were for |
| `map` | "WHERE · {PLACE}" | Static map image + caption | The route of the Exodus |
| `person` | "WHO · {NAME}" | Who they are, where else they appear | Nicodemus (John 3, 7, 19) |
| `crossRef` | "ECHO" | "This verse echoes…" + the echoed verse quoted | John 1:1 ↔ Genesis 1:1 |

**Rules:** 1 card every 6–10 verses; never twice in a row; never in the first 3 or last 2 verses of a chapter; never the same card twice for a user; chapters without editorial cards show none (no filler).

**Behaviour:** reference chips jump to the referenced verse in detour mode. Cards can be saved (bookmark in the top-right of the card) and shared as text.

**Content & data:** `context_cards.json`, keyed by `BOOK.chapter`, each with an `after_verse` hint. Editorial pipeline: AI-assisted drafts → theological review → copy edit (voice rules) → localisation. MVP target: cards for the 10 most-read books (JHN, PSA, GEN, MAT, LUK, MRK, ROM, PRO, ACT, EXO), ~600 cards.

**Analytics:** `context_card_viewed{id,type}`, `context_card_dwell{id,ms}`, `context_card_chip_tapped{id,ref}`, `context_card_saved{id}`.

**Acceptance criteria:**
- [ ] Insertion rules hold across all MVP chapters (automated test over the full dataset).
- [ ] Every card has sources recorded in data (not necessarily displayed) and a reviewer ID.
- [ ] Hebrew renders RTL with correct vowel points; Greek polytonic renders correctly.

---

## F5 Study sheet

**Purpose:** depth on demand. Understand a verse in seconds without leaving the feed.

**Entry points:** long-press a verse; rail **Study** button; search result "Study" action.

**Layout:** `StudySheet` (design-system §7.7). The verse dims and shifts above the sheet.

**Tabs (chips):**

| Chip | Content | Tier |
|---|---|---|
| **Simply** | The verse in plain modern language (2–3 sentences) + "In short: …" one-liner | Free |
| **Original word** | 1–2 key words: script, transliteration, Strong's number, range of meaning, how it's used elsewhere | Oliva+ (3 free/day) |
| **Context** | Who wrote it, to whom, when, what's happening, cultural notes | Oliva+ (3 free/day) |
| **Cross-refs** | 3–6 related verses, each quoted with one line on the connection; tap to open in detour | Free |

**Follow-up questions:** 2–3 suggestions per verse (pre-generated, reviewed). Tapping shows the pre-written answer. Free-text questions are **not** in MVP (no live AI generation; see open questions).

**Source footer:** always visible: lexicons/commentaries used + "AI-assisted, reviewed by our editorial team" + stance line where interpretation differs ("Christians read this in different ways; here are the main views.").

**Behaviour:** sheet opens at 64% detent, drag to large. Switching chips keeps scroll position per chip. "Copy" and "Share" in the sheet header. Free-tier counter is per day, resets at local midnight; when exhausted, locked chips show the Oliva+ sheet (F14) with an honest message.

**Content & data:** pre-generated per verse for MVP books, reviewed, and bundled in the read-only `assets/study/study.db` (built by `npm run build:study` from `data/studies/`; spec `docs/superpowers/specs/2026-12-03-study-database-design.md`). Each section keeps its confidence, so weak sections can be hidden. Cross-references store only their target and relationship: the quote comes from `bible.db` in the reader's current version. Not available verses show only Simply + Cross-refs with "Deeper study for this book is coming."

**States:** loading (if fetched later from CDN) → skeleton lines 300 ms min; offline + not cached → "Study notes need a connection the first time. They'll be saved for offline after." + Retry.

**Analytics:** `study_opened{ref,source}`, `study_chip_viewed{chip}`, `study_followup_tapped{q_id}`, `study_locked_hit{chip}`, `study_copied/shared`.

**Acceptance criteria:**
- [ ] Opens in < 150 ms from long-press for bundled books.
- [ ] Every answer displays a source footer; no answer speaks in the first person as God or a biblical figure (content lint rule).
- [ ] Free counter cannot be bypassed by reinstalling within the same day (Keychain-stored counter).

---

## F6 Day complete (plans)

*(Was "Chapter end", and before that "Selah". Changed 2026-12-01: the page now closes a reading-plan day, and Lire has no end page. Spec: `docs/superpowers/specs/2026-12-01-plan-reading-design.md`.)*

**Purpose:** closure, a moment to reflect, and a genuine stopping point at the end of a plan day. The anti-doomscroll moment.

**Entry points:** in plan reading (F16), swiping past the last verse of the day's last passage. Never shown in Lire, going backwards or when scrubbing.

**Layout:** `DayCompleteSlide` (`src/features/plan/components/day-complete-slide.tsx`, design-system §7.8): happy Oliva (static `oliva-happy-2`) → `{plan title}` → «&nbsp;La lecture du jour est terminée&nbsp;» → reflection question as plain text → one-line «&nbsp;À suivre&nbsp;» teaser → full-width primary **Terminé** and full-width secondary **Continuer la lecture** buttons anchored at the bottom. Exploration of the original page: [`research/chapter-end/index.html`](../research/chapter-end/index.html).

**Behaviour:**
- Oliva and the title are already in place as the page slides in. On arrival the success haptic plays and the question, teaser and buttons fade in, 80 ms apart (design-system §8.2). Optional chime (§10). *(Changed 2026-12-05: the celebration sprite is removed.)*
- **Arriving completes the day** for that plan: every assignment of day *d* counts as done, even if some verses were passed quickly. Only its assigned verses are marked read in the Bible record (F3), so a partial range does not finish the rest of the chapter. Only the plan being read moves (F16).
- **Prompt, text only:** «&nbsp;Qu’est-ce qui t’a marqué dans cette lecture ?&nbsp;». No card or text field: the page invites a pause, it asks for nothing.
- **Up next:** «&nbsp;À suivre · Jour {n} : {chapters}&nbsp;» on one line.
- **Ways forward:** «&nbsp;Terminé&nbsp;» closes plan reading and returns to where it was opened (plan sheet, Aujourd’hui or Découvrir). «&nbsp;Continuer la lecture&nbsp;» opens the next day for readers who want to read ahead (self-paced, F16). The page never auto-advances.
- **Last day:** status «&nbsp;Plan terminé&nbsp;», the plan's grown Oliva (stage 5) under the title, no teaser or read-ahead button.
- Coming back to the same page in a session shows its final state at once: no replay, no second haptic.

**Analytics:** `day_complete_viewed{plan,day}`, `day_complete_done{plan,day}`, `day_complete_read_ahead{plan,day}`, `day_complete_backgrounded{plan,day}`.

**Acceptance criteria:**
- [x] Never shown in Lire, when navigating backwards or scrubbing.
- [x] Never auto-advances: moving on needs a button.
- [x] The haptic and fades play once per session; a revisit shows the final state.
- [x] Reduce Motion: fades only, no rise.
- [x] Arriving twice doesn't change the plan's progress again.

---

## F7 Chapter picker and reading map

**Purpose:** go anywhere quickly and see progress across the whole Bible.

**Entry points:** book pill in the Read top bar (Lire only); later Discover → "All books".

**Specs:** `docs/superpowers/specs/2026-12-03-book-picker-design.md` (book list), `docs/superpowers/specs/2026-12-04-chapter-picker-design.md` (chapter page). *(Changed 2026-12-03: a single list with two testament sections replaces the segmented control, genre groups and per-book progress bars, and a book opens its own chapter screen instead of a grid inside the list.)*

**Layout:** a form sheet at full height titled «&nbsp;Livres&nbsp;», with a close button and a native search bar («&nbsp;Rechercher un livre&nbsp;»).
- One scrolling list of the version's books in canonical order (66 in Darby, 74 in AELF), under two section headers: «&nbsp;Ancien Testament&nbsp;», «&nbsp;Nouveau Testament&nbsp;».
- Each row shows the book name, the chapter count («&nbsp;50 chapitres&nbsp;») and a green check (`checkmark.circle.fill`, `state.success`) when the book is finished. There is no partial progress on a row.
- The book being read has a small gold dot and a semibold name. *(The sheet opened scrolled to it until 2026-12-04; removed.)*
- Search filters by book name, ignoring case, accents and spaces («&nbsp;genese&nbsp;» finds Genèse, «&nbsp;1co&nbsp;» finds 1 Corinthiens). A section with no match hides. With no match at all: «&nbsp;Aucun livre ne correspond à «&nbsp;{query}&nbsp;».&nbsp;»

**Behaviour:**
- A book is **finished** when every chapter the version has is finished (F3 rule), including chapters finished in a reading plan. Nothing new is stored.
- Tapping a book pushes its **chapter screen** inside the sheet (`/books/[book]`), titled with the book's name and with a back button.
- **Chapter page:**
  - At the top, the book's progress: «&nbsp;{n} / {total} chapitres lus&nbsp;» with a progress bar.
  - Then a compact grid, 5 square tiles per row, numbers in tabular figures. A finished chapter gets a small gold check (`accent.primary`) in its corner. Unread and partly read chapters show only their number. The chapter Lire is on is filled with `text.primary`, with its number in `bg.app`.
- **Tap a chapter:** the sheet closes and Lire reopens on that chapter's first verse; the resume point moves there. A tap on the current chapter only closes the sheet. *(Decided 2026-12-04: no "continue at verse 12" choice.)*
- **Long-press a chapter:** a native action sheet, titled «&nbsp;Chapitre {n}&nbsp;», with «&nbsp;Marquer comme lu&nbsp;» (or «&nbsp;Marquer comme non lu&nbsp;» on a finished chapter) and «&nbsp;Annuler&nbsp;».
  - Marking read sets every verse of the chapter read in this version. Marking unread clears the chapter's read verses, in every version. Likes and the resume point are untouched.
  - VoiceOver offers the same action as a custom action on the tile.

**Acceptance criteria:**
- [x] Any chapter reachable in ≤ 3 taps from Read (pill → book → chapter).
- [ ] Progress state matches F3 reading rules exactly.
- [x] Books in canonical order, by testament, with chapter counts and a check on finished books.
- [x] Search is accent-insensitive.

---

## F8 Daily bread and the olive tree

**Purpose:** a habit loop with grace. Show consistency and growth without guilt.

**Entry points:** the Daily bread card at the top of Today.

**Rules:**
- A **reading day** = five distinct verse keys encountered on the user's current local calendar day (from 00:00 until the next midnight). A verse is encountered when its slide stays settled on screen for at least 1.5 s (F3); scrubbing past it does not count. Encounters in Lire and plan reading combine toward the same five verses. Rereading a verse on a later day counts again, but seeing the same key twice in one day counts once. Opening the app, completing a plan day, or manually marking a chapter read does not itself add verse encounters. Other verse feeds, such as a future random-verse feed, can contribute when they record the same settled-verse encounter.
- **Daily bread** = strict consecutive reading days, with no forgiven days or freezes.
- Missing a reading day ends the current run: the number resets to 0, but the tree **never loses leaves**, and "Longest run" and "Total days in the Word" are kept and shown with equal prominence.

**Growth screen layout** (modal, inspired by BitePal's streak page; details in the streak-card spec):
1. Native iOS close control in the top-right; no share button.
2. Large current streak number and « jours de suite » beside Oliva at her growth stage (design-system §5.1).
3. Month calendar in a rounded surface, with read days and today marked distinctly; previous and next month controls.
4. Stats for Total days in the Word · Chapters finished · Books finished · Longest run, then the milestones list. This content scrolls below the calendar; there is no separate Oliva panel, streak-saver card or badge.

**Growth:** Oliva's stage comes from total days in the Word (thresholds in design-system §5.1), so it can never go back; each newly qualified reading day highlights a new leaf (max one per day).

**Copy examples:** « 3 jours de suite » · « Aujourd’hui · 2 versets sur 5 lus » · « Un moment dans la Parole aujourd’hui ». A gap adds no special copy.

**Analytics:** `growth_viewed`, `reading_day_recorded{type}`, `run_ended{length}`, `milestone_reached{id}`.

**Acceptance criteria:**
- [ ] No string anywhere in the app uses loss framing (lint list in foundations §4).
- [ ] Time-zone change and DST do not create or delete reading days.
- [ ] Tree state is deterministic from reading history (re-derivable after reinstall with sync).

---

## F9 Discover — search, start here, saved

**Purpose:** find a verse, find a starting point, find what you saved.

**Entry points:** Discover tab.

**Layout (top → bottom):**
1. **Search field** (sticky): "Search a word, verse or reference".
2. **Reading plans** (built, F16) — the starting points. Two kinds of card. First an **« En cours »** shelf of **active plan cards**, one per active plan (newest first), shown only when one is active: eyebrow « JOUR 5 SUR 21 », title, « Aujourd’hui : Jean 5 · 5 min », progress bar, the plan's Oliva and « Continuer ». With several, each card leaves the next one peeking. Then one shelf per plan group (eyebrow `label`, heading `title`) of **shelf cards**, which show only facts about the plan, never progress: artwork (fallback: the plan's grown Oliva on `bg.inset`), title, caption, then « 21 jours » (calendar icon) and « 5 min par jour » (clock icon). An active plan's shelf card gets a small check in the artwork's top-right corner. Shelf cards widen with Dynamic Type so words never break. Every card opens the plan sheet. These shelves replace the earlier "Start here" cards ("Meet Jesus — Gospel of John" is the `start-with-john` plan); the other starting points become plans in the catalogue. Personalising the order by onboarding reasons is still to do.
3. **Topics** — chips opening curated verse collections in the feed: Peace · Hope · Forgiveness · Strength · Love · Grief · Gratitude · Anxiety · Purpose. (Collections play as a feed with a "Collection: Peace · 4 of 15" top bar and a short end page.)
4. **Saved** — segmented: **J'aime** (verses you liked, newest first) · **Bookmarks** (verses and context cards) · **Reflections** (from Reflect, newest first, with reference). Each item opens in detour mode.
5. **All books** → Chapter picker (F7).

**Search behaviour:**
- Reference parsing first: "jn 3 16", "Jean 3:16", "Ps 23", "1 Co 13" → jump directly (localised book name and abbreviation table per language).
- Otherwise full-text search across the active translation, accent- and case-insensitive, with simple stemming for FR/EN; results grouped by book with counts, each result shows the verse with the match highlighted in `gold`; tap → detour; swipe-left action "Study".
- On-device index (SQLite FTS5) built at first launch per installed translation (< 3 s, background).
- Empty state: recent searches + suggestions ("love", "peace", "Psaume 23").
- No results: "No verses found for "{query}". Try a shorter word or a reference like John 3:16."

**Analytics:** `search_performed{type: ref|text, results_count}` (no query text logged), `start_here_opened{id}`, `topic_opened{id}`, `saved_item_opened{kind}`.

**Acceptance criteria:**
- [ ] Reference queries in FR and EN resolve for all 66 books, including numbered books and common abbreviations.
- [ ] Full-text results return in < 200 ms for single-word queries on iPhone 12.
- [ ] Search queries are never sent off device.

---

## F10 Share cards

**Purpose:** let readers share a verse beautifully — Oliva's organic growth loop.

**Entry points:** rail **Share**; long-press VOTD; Study sheet header; Saved items.

**Layout:** full-screen editor: 9:16 preview of the verse on its scene (`ShareCanvas`), scene picker row (current scene + `dawn`, `cosmos`, `water`, `parchment`, `dusk`), toggle "Show reference" (on, locked on — Scripture is always shared with its reference), toggle "Show translation", buttons **Save image** and **Share** (system share sheet; Instagram Stories via its URL scheme when installed).

**Rules:** watermark "read on Oliva" (small, 60% opacity, bottom center) — can't be removed in free tier; Oliva+ can hide it. Text is always the exact translation text. Long verses auto-size; verses > 400 characters offer "Share as text" instead.

**Analytics:** `share_opened{source}`, `share_completed{destination,scene}` (destination when known), `share_saved_image`.

**Acceptance criteria:**
- [ ] Rendered image is 1080 × 1920 px, text crisp, contrast AAA.
- [ ] Translation copyright/attribution line added automatically when the translation requires it.

---

## F11 Translations and language

**Purpose:** read in your language, in a translation you trust.

**MVP translations (bundled, public domain):**
- **French — J. N. Darby (JND, 1885)** — already in the repo as `jnd.json` (source: only.bible; attribution "Bibles et Publications Chrétiennes"; subheadings and footnotes removed).
- **English — one public-domain modern translation** (Berean Standard Bible or World English Bible) **+ KJV**. Decision pending (open question 1).
- Further FR option to evaluate: Louis Segond 1910 (public domain).

**Behaviour:**
- Settings → Bible: choose translation; switching keeps the same book/chapter/verse (versification mapping table for differences between traditions, e.g. Psalm numbering).
- Optional **Compare** in Study sheet header: shows the verse in the other installed translations (MVP: installed ones only).
- App UI language follows iOS language (FR, EN in MVP); Bible translation is independent of UI language.

**Versification:** a verse key (`GEN.1.1`, `EST.4.17a`) is shared by every translation and is the row's own address, with one exception: JND Daniel 3:24–33 are keyed 3:91–100 (AELF's numbering, which includes the Greek additions 3:24–90) and keep "24"…"33" as their label. Lettered verses keep their letter in the key; a range ("3-4") is keyed by its first verse and shown with its label. A translation that lacks a verse (Psalm headings in AELF, the Greek additions in JND) simply doesn't show it. Switching translation reopens on the same key, else the next verse it has. Build: `scripts/build-bible-db.mjs`, which fails when the versification snapshot changes. Spec: `docs/superpowers/specs/2026-12-02-bible-database-design.md`.

**Data format (normalised, all translations):** one JSON array of `{code, book, chapter, verse, text}` per translation plus `meta` (id, title, language, rights, attribution) — exactly the shape of `jnd.json`, built into `assets/bible/bible.db` (tables `versions`, `books`, `chapters`, `verses`). Book `code`s use the 3-letter USFM-style codes found in `jnd.json` (GEN … REV) as the canonical key across the app (scenes, cards, study, progress).

**Acceptance criteria:**
- [ ] Translation switch preserves resume point and progress.
- [ ] Attribution from `meta.rights` shown in Settings → Bible → About this translation.

---

## F12 Notifications and widgets

**Notification (MVP: exactly one type):** daily reminder at the user's chosen time.
- Content: the day's VOTD opening words + invitation, e.g. title "Psalm 23 is waiting", body "The LORD is my shepherd…". Copy varies across a reviewed pool of ~30 templates; never loss-framed.
- Skipped automatically if the user already had a reading day today.
- Tapping opens Today (VOTD highlighted).

**Widgets (WidgetKit):**
| Widget | Sizes | Content | Tap |
|---|---|---|---|
| Verse of the day | Small, Medium, Lock screen (rectangular) | Verse + reference on its scene (lock screen: text only) | Opens VOTD in Read |
| Continue reading | Small, Lock screen (circular) | Book + chapter + progress ring | Opens resume point |
| Daily bread | Small | Tree stage + days count + week dots | Opens Growth |

Widgets refresh at local midnight and after each reading session (App Group shared container).

**Acceptance criteria:**
- [ ] Never more than one notification per day from Oliva.
- [ ] Widgets render correctly in light, dark and tinted (iOS 18+) modes.

---

## F13 Settings

Grouped list, `bg.app`:

- **Bible:** translation, compare translations, about this translation (rights/attribution).
- **Reading:** text size (also follows Dynamic Type), "Feel each verse" (selection haptic), page sound, day-complete chime, highlighted key words on/off, pause nudge on/off, start my day on Today.
- **Daily bread:** reminder time / off.
- **Oliva+:** status, manage subscription (system sheet), restore purchases.
- **Account (optional):** Sign in with Apple for sync across devices (iCloud/CloudKit private DB); sign out; delete account and data.
- **Privacy:** "What we collect" plain-language page; analytics opt-out toggle; export my data (reflections, saved, progress as JSON/Markdown); erase all local data (two-step confirmation).
- **About:** our commitments (foundations §3 as a readable page), editorial policy and sources, contact/support, licences (fonts, translations), version.
- **Replay welcome.**

**Acceptance criteria:**
- [ ] Every toggle takes effect immediately without restart.
- [ ] Export produces a file via the share sheet containing all user-created content.

---

## F14 Oliva+ (paywall)

**Principle:** Scripture is always free. Oliva+ pays for depth and audio.

| Free forever | Oliva+ |
|---|---|
| Full Bible text, all bundled translations | Unlimited Original word + Context in Study |
| Verse feed, scenes, context cards | Audio narration + auto-scroll (1.1) |
| Day complete, reflections, saved | Ambient soundscapes (1.1) |
| Daily bread, Oliva's growth, milestones | Reading plans incl. seasonal (1.1) |
| Simply + Cross-refs in Study, 3 deeper notes/day | Hide share watermark, extra share scenes |
| Search, widgets, reminder | Supporting the mission |

**Offer timing:** never during onboarding; first soft offer after the 3rd reading day (a card in Today, dismissible, shown at most once per week); otherwise only when the user taps a locked feature.

**Paywall layout:** `dusk` scene, headline "Go deeper", the table above (Oliva+ column only), one product with two periods (monthly / yearly, yearly pre-selected and labelled with real savings), 7-day free trial on yearly with a clear "You'll be charged on {date}. Cancel anytime in Settings." line, "Restore purchases", "Not now" visible at the same level as the CTA. Pricing to be tested (placeholder: €4.99/month, €34.99/year). One product family only — no multiple overlapping price points.

**Implementation:** StoreKit 2, `SubscriptionStoreView` or custom view; entitlement cached; family sharing on.

**Acceptance criteria:**
- [ ] Cancelling or not subscribing never removes access to any free feature listed above.
- [ ] Trial end date displayed in the user's locale before purchase.

---

## F15 Data, offline, privacy and analytics

Non-UI requirements that apply to all features.

- **Offline-first:** Bible text, scenes, highlights, VOTD calendar, MVP context cards and study notes for MVP books are bundled (~20–40 MB). Later content downloads in the background and is cached.
- **Storage:** Bible text in a read-only bundled SQLite file (`assets/bible/bible.db`, every translation, F11). Verse studies in a separate read-only `assets/study/study.db` (F5). SwiftData (or SQLite) for progress, likes, bookmarks, reflections, streak history; SQLite FTS5 for search (enabled in `expo-sqlite`, unused so far). Optional sync via CloudKit private database (no Oliva-run server for user content in MVP).
- **Backend (MVP):** static content CDN only (cards/study updates, VOTD updates). No user accounts on Oliva servers.
- **Online content adds, never blocks:** a screen renders the same without a network; fetched content is a side effect with a timeout, and a failure never shows an error where bundled content would do. First request: the dev-only daily-readings proof of concept on Today (F2); rules and open points in `docs/research/online-content-and-rss.md`.
- **Analytics:** first-party, privacy-preserving (e.g. TelemetryDeck or self-hosted), no IDFA, no third-party ad SDKs, App Tracking Transparency prompt never shown (we don't track). Events listed per feature; no verse text, query text or reflection text ever leaves the device.
- **Privacy label target:** "Data Not Collected" or, at most, "Usage Data — not linked to you".
- **Content safety:** all generated content passes a lint step (no first-person divine voice, no medical/pastoral directives, sources present) and human review before shipping.

---

## F16 Reading plans

*Release 1.1. The data layer is built. Screens: Découvrir shelves, the plan sheet and the Today card, designed in `docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md`; plan reading and the day-complete page in `docs/superpowers/specs/2026-12-01-plan-reading-design.md`.*

**Purpose:** let the reader commit to a short daily reading and finish one part of the Bible in a few days, weeks or months. Plans sit on shelves of similar plans, like a library.

**Entry points:** plan shelves in Découvrir (F9) and the plan card in Today (F2, item 5) open the plan sheet (`/plan/[id]`, a form sheet with no list of days). « Continuer la lecture » on the sheet, and « Continuer » on the active plan card, open **plan reading** (`/plan/[id]/read`): the verse feed (F3) full screen over the current day's passages, ending on the day-complete page (F6).

**Plan reading header:** keep the same book/chapter and verse-position pills as Lire, on one line. The book/chapter pill is a static label without the picker chevron; there is no chapter selector in a plan. A native close button sits at the right edge of that line, above the feed, and stays available when feed chrome is hidden. The position pill leaves room for it. The verse area and progress thread keep their existing vertical positions.

**Content & data:**
- **Catalogue:** `src/data/plans/plan-groups.json`, bundled (works offline, F15), typed in `src/domains/plans/types.ts`, loaded by `src/domains/plans/repository.ts`. French, using *tu*. The topic shelf uses “Courts et ciblés” / “Thèmes et saisons”.
- **Group** (a shelf): `id` (stable slug), `label` (eyebrow, e.g. «&nbsp;Pour les nouveaux lecteurs&nbsp;»), `title` (heading, e.g. «&nbsp;Recommandé pour débuter&nbsp;»), `plans`. A plan belongs to exactly one group; plan ids are unique across groups.
- **Plan:** `id` (stable slug, used in storage and analytics, never renamed), `image` (key; `""` until art exists, the UI then shows a fallback scene), `title`, `caption` (short hook on the card), `description` (detail page), `duration` (days), `commitment` (minutes per day), `days` (`days[d - 1]` lists ordered passages for day *d*: a chapter string such as `"JHN.1"` or an inclusive range such as `{ "chapter": "JHN.11", "from": "7", "to": "36" }`. Whole chapters and multiple ranges from the same or different books can be mixed; verse IDs are strings to support lettered verses).
- **Validation:** `npm run validate:plans` fails on duplicate or non-kebab-case ids, missing text, `duration ≠ days.length`, empty days, malformed or reversed range bounds, or chapters/endpoints missing from any Bible version (`scripts/bible-db/sources.mjs`): a plan must read the same in every version. It warns when `commitment` is more than 50% off the estimate (selected words per day ÷ 200 words per minute). Run it after every catalogue change.
- **Progress:** `src/domains/plans/store.ts`, on device, key `oliva.plans.v1`. Per started plan: `startedAt`, `done` (assignment key → time finished; `JHN.1` for a whole chapter, `JHN.11:7-36` for a range), `finishedAt`, `updatedAt` (last start or progress), `resume` (the plan's own last settled verse; never Lire's). Several plans can be active at once; the active plan with the newest `updatedAt` is the one Today shows.
- **Status** (derived, `planStatus`): not started · active · finished. A plan whose days are all done counts as finished even without `finishedAt`.
- **Plan's Oliva** (derived, `planSummary(…).stage`): each plan grows its own Oliva, 1 seed · 2 sprout · 3 seedling · 4 Oliva · 5 grown, with `stage = finished ? 5 : completedDays = 0 ? 1 : 2 + min(2, floor(completedDays / duration × 3))`. A 21-day plan sprouts after its first day done, is a seedling from 7, Oliva from 14, and grown only once finished. Drawn with `PlantGrowth`, the same paintings as the reader's own Oliva (design-system §5.1).

**Behaviour:**
- **Self-paced.** Today's reading is the first day with an unfinished assignment (`currentDay` in `src/domains/plans/utils.ts`), never a calendar day. Nothing falls behind and there is no catch-up list. Reading ahead counts.
- **When a day counts:** when the reader arrives on its day-complete page (F6) in that plan's reading. Every assignment of the day is then done for that plan, and only that plan, even if another active plan has the same chapters. *(Changed 2026-12-01: previously any finished chapter, read anywhere, counted for every active plan.)*
- **Lire never counts toward a plan.** One way only: a completed plan day marks only its assigned verses read in the Bible record (F3); nothing read in Lire changes a plan's `done`.
- **Resume:** plan reading reopens on the plan's own last verse when it is in the current day, otherwise on the day's first unfinished passage. It never moves Lire's resume point.
- Progress is kept per assignment (whole chapter or exact range), not per day, so it stays valid if a content update rearranges a plan's days.
- **Leaving** a plan drops its progress; there is no "abandoned" state. **Starting again** a finished or active plan restarts it from day 1.

**Verse-range catalogue (2026-12-04):** the “Courts et ciblés” / “Thèmes et saisons” shelf includes “Du réconfort dans le deuil”, 10 days, 3 min/day. Day 1 uses `PSA.34.16–23` to match English Psalm 34:15–22. Full assignments, numbering and compatibility rules: [`2026-12-04-plan-verse-ranges-design.md`](../superpowers/specs/2026-12-04-plan-verse-ranges-design.md). The same shelf also includes “Le fruit de l’Esprit” (`fruit-of-the-spirit`), 10 days, 3 min/day, with one supplied passage per day in order; every verse number matches both JND and AELF without adjustment. Existing whole-chapter saved progress stays valid. Identical repeated assignments share completion; distinct ranges have separate keys.

**Added 2026-12-05:** “Apprendre à prier” (`learning-to-pray`), 10 days at 3 min/day, and “La semaine sainte” (`holy-week`), 8 days at 4 min/day, join the same shelf. Each day contains one passage in the supplied order. Psalm 51:1–17 maps to `PSA.51.3–19` because the heading takes two verses; Psalm 13:1–6 maps to `PSA.13.2–6` because the heading takes verse 1 and the final two English verses share verse 6 in both bundled versions. All other references retain their numbers. See the [verse-range design](../superpowers/specs/2026-12-04-plan-verse-ranges-design.md) for all assignments.

**Also added 2026-12-05:** “La paix pour les cœurs inquiets” (`peace-for-anxious-hearts`), 17 days at 3 min/day, and “Le sermon sur la montagne” (`sermon-on-the-mount`), 7 days at 3 min/day. They keep the supplied passage order with one passage per day. English Psalm 46:1–11 maps to `PSA.46.2–12` because its heading occupies verse 1; Psalm 23:1–6 and Psalm 139:1–18 map directly. All assignments are listed in the [verse-range design](../superpowers/specs/2026-12-04-plan-verse-ranges-design.md).

**States:** not started · in progress (day *n* of *duration*) · finished · restarted.

**Copy:** never "behind", "missed" or "catch up". Plan copy follows foundations §4 (plain, warm, no jargon).

**Analytics (when the screens are built):** `plan_started{id}`, `plan_day_completed{id,day}`, `plan_finished{id,days_elapsed}`, `plan_left{id,completed_days}`.

**Acceptance criteria:**
- [ ] `npm run validate:plans` passes for the shipped catalogue.
- [ ] A chapter read before a plan started doesn't count until it's finished again.
- [ ] Missing days never changes what today's reading is, and no copy refers to missed days.

**Open question:** foundations §3 and F14 put plans in Oliva+, but «&nbsp;Commencer par Jean&nbsp;» is for the new-believer persona. Should beginner plans be free? If only some plans are paid, a per-plan `access: "free" | "plus"` field can be added without breaking existing data.

---

## Post-MVP roadmap

Brief by design — each item needs its own spec before building.

### 1.1 — Together
- **Reading groups** (2–8 people, invite link, Sign in with Apple required): see who read today, shared chapter of the day, group chapter reflections visible to members only.
- **Grove:** members' Olivas side by side.
- **Like counts + presence line** in the feed ("Maya & 2 friends read this today"), counts aggregated anonymously.
- **Audio narration + hands-free auto-scroll** (Oliva+), lock-screen controls, sleep timer.
- **Reading plans** ([F16](#f16-reading-plans)), including seasonal plans following the church calendar (Advent, Lent, Easter) — Oliva+.
- **Ambient soundscapes** per scene — Oliva+.
- Remove the "Reflect" private-only limitation: reflections can be shared to a group.

### 1.2 — Differentiate
- **Doomscroll prompt:** opt-in; user picks apps (FamilyControls `FamilyActivityPicker`); when one opens, a shield shows one verse with "Read 3 more verses" and "Open {app}" (never a hard block). Requires Apple's Family Controls distribution entitlement — request early.
- **Prayer wall** per verse within groups, moderated.
- **Year in the Word:** shareable year-end recap (chapters, books, favourite verse, tree).
- More translations (licensed modern translations where affordable) and languages (ES, NL, PT).
- Highlights with colours; notes export to Markdown.

### Later
- iPad layout, Apple Watch (verse of the day complication, daily bread), CarPlay audio.
- Android.
- Family mode (kids' scenes, parental summary without surveillance).
- Church partners: a leader can create a group plan for a congregation (no member tracking dashboards).
- Optional "red-letter" reader setting.
- Free-text questions in Study with live AI, only with strict guardrails and citations.

---

## Open questions

1. **English translation for MVP:** BSB (modern, public domain since 2023) vs WEB, plus KJV? Or launch FR-only first?
2. **French default:** Darby (already in repo) vs Louis Segond 1910 as the default French reading text; *tu* vs *vous* in UI copy.
3. **Editorial stance:** which reviewers, which statement of faith (if any), and how to present differing interpretations.
4. **Context card volume:** is ~600 cards for 10 books enough for launch, or should frequency be lower in books without cards?
5. **Like counts in MVP:** keep private (no backend) or ship anonymous counts at launch for social proof?
6. **Pricing** and whether to offer a lifetime purchase.
7. **Name:** "Oliva" chosen (2026-11-30). Still to check: trademark and App Store availability in FR/EN markets, and that "Oliva" reads well in French (it is Latin/Italian/Spanish for *olive*; French is *olive*).
