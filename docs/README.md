# Oliva — Documentation index

Oliva is an iOS app for reading the Bible one verse at a time in a full-screen vertical feed, with Oliva — a small watercolor olive sprout — as its companion. This folder holds everything decided so far. **Start here**, then open only the file you need.

## Map

| Path | What it is | Read it when |
|---|---|---|
| [`brand/foundations.md`](brand/foundations.md) | **Why the app exists**, who it serves, what motivates people, the commitments for how the app treats them, **voice & tone**, product vocabulary, **Oliva the character** (personality, where it appears, what it never does). | Before any product decision, feature idea or piece of copy. |
| [`brand/design-system.md`](brand/design-system.md) | **How the app looks, moves and sounds**: color tokens, scenes (feed backgrounds) and genre mapping, typography, layout, iconography, components, motion, haptics, sound, the Oliva character (palette, motion, assets, growth stages), accessibility, SwiftUI notes. | Before building or changing any screen, component, animation, haptic or sound. |
| [`product/features.md`](product/features.md) | **What the app does, screen by screen.** MVP features F1–F15 and 1.1 reading plans (F16) in detail (purpose, layout, behaviour, data, states, copy, analytics, acceptance criteria), post-MVP roadmap, open questions. | Before implementing, estimating or testing a feature. |
| [`engineering/architecture.md`](engineering/architecture.md) | **Where code lives under `src/`:** features (areas of the app), domains (books, plans), shared components, the import rules, `index.ts` use, naming, storage keys. | Before adding a file under `src/`, or moving one. |
| [`research/scroll-the-bible-teardown.md`](research/scroll-the-bible-teardown.md) | Teardown of the reference app *Scroll The Bible*: facts, features, observed UI, psychology, weaknesses. | To understand where the concept comes from. |
| [`research/mobbin-references.md`](research/mobbin-references.md) | UI references from Mobbin (TikTok, Duolingo, Matter, Headspace, Finch…) with links, what was adopted and what was rejected. | When looking for the source of a pattern or more inspiration. |
| [`research/avatar-evaluation.md`](research/avatar-evaluation.md) | Should the app have an avatar/mascot? Risks in a religious context, scored options. Original decision (no character) revised 2026-11-30 to Oliva with guardrails. | Before proposing any character, persona or AI voice. |
| [`research/redesign-report/index.html`](research/redesign-report/index.html) | The original HTML report with interactive feed prototype and 8 phone mockups. Frames from the reference app's screen recording in `assets/frames/`. Also published as a private artifact: https://claude.ai/artifact/XA3B6aZXeB2sbr1T5T4y6N | To see what the key screens look like. |
| [`research/chapter-end/index.html`](research/chapter-end/index.html) | Chapter-end page exploration, version 3, now the plan day-complete page (F6, see the plan-reading spec) (approved design with the Oliva celebration sprite): interactive phone prototype of the page and the next/previous chapter transitions, timelines, states, and the recommendation. `oliva-celebration-256.png` is a lighter copy of the sprite sheet for the page only. From the 2026-11-30 brainstorm. | Before changing the chapter-end page or chapter transitions. |
| [`superpowers/plans/2026-11-30-chapter-end.md`](superpowers/plans/2026-11-30-chapter-end.md) | Implementation plan for the chapter-end page, the Oliva sprite player and chapter transitions: tasks, interfaces, Simulator checks, doc updates. | Before building or reviewing that work. |
| [`superpowers/plans/2026-12-01-reading-plans.md`](superpowers/plans/2026-12-01-reading-plans.md) | Plan for the reading-plans data layer (F16): catalogue schema, validator, progress store, the decisions behind them. | Before building plan screens or changing plan data. |
| [`brand/assets/oliva-art-direction.webp`](brand/assets/oliva-art-direction.webp) | Oliva art direction sheet: hero, turnaround, six expressions, growth journey, wordmark. `oliva-cutouts-on-dark.png` beside it previews the cutouts on the dark theme. | Before drawing, animating or placing Oliva. |
| [`brand/assets/oliva-masters/README.md`](brand/assets/oliva-masters/README.md) · [`brand/assets/oliva-masters/`](brand/assets/oliva-masters/) | Permanent reference library: 18 transparent 1254 px static masters, untouched generated `sources/`, exact `prompts/`, original `legacy/` cutouts and `manifest.json`. Includes storage, cleanup and export guidance. | Before creating a new Oliva pose or rebuilding high-resolution static assets. |
| [`brand/oliva-celebration.md`](brand/oliva-celebration.md) | Non-looping 24-frame celebration ending at the apex: asset map, iPhone resolution guidance, playback, source and rebuild instructions. | Before exporting or playing the celebration sprite. |
| [`../assets/images/oliva/`](../assets/images/oliva/) | 18 unique static Oliva drawings plus the existing grown/back-view alternate name, on 200 pt transparent square canvases: 200 px base files, 400 px `@2x` and 600 px `@3x` variants (57 PNGs), listed in design-system §5. | When putting Oliva on a screen. |
| [`../scripts/build-oliva-static.py`](../scripts/build-oliva-static.py) · [`../output/imagegen/oliva-static-200pt/`](../output/imagegen/oliva-static-200pt/) | Deterministic export from native high-resolution masters; export manifest, validation, light/dark previews and download ZIP. No source upscaling. Source-quality and layout notes: design-system §5. | When reviewing or rebuilding the 200 pt static assets. |
| [`../scripts/prepare-oliva-master.py`](../scripts/prepare-oliva-master.py) · [`../scripts/oliva_asset_tools.py`](../scripts/oliva_asset_tools.py) · [`../output/imagegen/oliva-static-highres/`](../output/imagegen/oliva-static-highres/) | Single-master alpha cleanup and shared image tools; cleanup measurements, pre-replacement sprite fingerprints and an archived ZIP of the earlier resampled static assets. | When cleaning a new generated master or checking reference provenance. |
| [`../scripts/build-oliva-curious-trial.py`](../scripts/build-oliva-curious-trial.py) · [`../output/imagegen/oliva-curious-quality-trial/`](../output/imagegen/oliva-curious-quality-trial/) | Historical curious-pose quality trial: clean cutout, 200/400/600 px exports, prompt, light/dark comparisons, report and ZIP. **Approved and installed:** its master now lives in the permanent master library. | When reviewing the comparison that established the new static-art quality. |
| [`../assets/images/oliva/celebration/`](../assets/images/oliva/celebration/) | Transparent 512 / 768 px-per-frame celebration atlases and matching JSON coordinates/timing. | When integrating the completed one-second sprite asset. |
| [`../output/imagegen/oliva-celebration/`](../output/imagegen/oliva-celebration/) · [`../scripts/build-oliva-celebration.py`](../scripts/build-oliva-celebration.py) | Download ZIP, individual frames, previews, fixed source layers, generation prompt, validation report and deterministic builder; all files listed in the celebration doc. | When reviewing, downloading or rebuilding the final sprite. |
| [`../output/imagegen/oliva-celebration-draft/`](../output/imagegen/oliva-celebration-draft/) | Generated 48-frame celebration drafts, `manifest.json` (grid, timing, known issues), and `prompt.txt` (generation prompt). **Not ready for app integration:** background artifacts and differences in soil/details remain. | When reviewing the celebration sprite draft; do not use as a production animation. |
| [`../data/jnd.json`](../data/jnd.json) | Bible text source (built into `assets/bible/bible.db`, below): French J. N. Darby translation (public domain), 31,167 verses, `{meta, verses:[{code, book, chapter, verse, text}]}`. Canonical book codes (GEN…REV) used across all docs. | When working with Bible text, references or book codes. |
| [`../data/aelf.json`](../data/aelf.json) · [`../scripts/build-aelf.mjs`](../scripts/build-aelf.mjs) | French liturgical translation from aelf.org (© AELF, not public domain; permission needed before shipping), 74 books, 35,479 verses, `{meta, verses:[{code, short_code, book, chapter, verse, label?, text}]}`. Built with `npm run build:aelf` (pages cached in `.cache/aelf/`). Psalms use the Hebrew numbering, like jnd.json. Lettered and range verses share their number and carry a `label` ("17a", "3-4"); verse 0 is a paragraph printed before verse 1; lines of poetry are separated by `\n`. The script header documents every rule. | When adding the AELF version or changing how it is built. |
| [`../assets/bible/bible.db`](../assets/bible/bible.db) · [`../scripts/build-bible-db.mjs`](../scripts/build-bible-db.mjs) · [`../scripts/bible-db/`](../scripts/bible-db/) | The read-only SQLite database the app reads one chapter at a time: every version in `sources.mjs`, schema in `schema.sql`, verse keys shared by every version (`EST.4.17a`; JND Daniel 3:24–33 keyed 91–100). `npm run build:bible` rebuilds it and writes the copied file's hashed name to `src/data/bible/bible-db.json`; it fails when `versification-diff.json` (every key one version has and another lacks) changes, until rerun with `-- --update-diff`. Spec: `superpowers/specs/2026-12-02-bible-database-design.md`. | After changing a Bible source, adding a version, or touching verse keys. |
| [`../data/testaments.json`](../data/testaments.json) · [`../data/aelf-book-names.json`](../data/aelf-book-names.json) | Every book code (the 66 of jnd.json plus TOB, JDT, 1MA, 2MA, WIS, SIR, BAR, LJE) → `"old"` or `"new"` testament, in Catholic canonical order (Psalms in the Old Testament); and each code → AELF's full book title (generated by the build script). | When grouping books by testament or showing full book titles. |
| [`superpowers/specs/2026-12-01-reading-plan-screens-design.md`](superpowers/specs/2026-12-01-reading-plan-screens-design.md) | Design for the reading-plan screens: Découvrir shelves, the plan sheet, the Today plan card, faceless plan trees that grow per plan. From the 2026-12-01 brainstorm. | Before building or changing any plan screen. |
| [`superpowers/specs/2026-12-01-plan-reading-design.md`](superpowers/specs/2026-12-01-plan-reading-design.md) | Design for reading a plan: one shared verse feed with two entry points (Lire and plans), plan-only progress, the day-complete page that replaces the chapter end, no end page in Lire. From the 2026-12-01 brainstorm. | Before changing the verse feed, plan reading or how reading counts toward plans. |
| [`superpowers/plans/2026-12-01-plan-reading.md`](superpowers/plans/2026-12-01-plan-reading.md) | Implementation plan for plan reading: books and plans domain helpers and tests, the session-driven `VerseFeed`, Lire without an end page, the plan reading route and day-complete page, doc updates. | Before building or reviewing that work. |
| [`superpowers/specs/2026-12-02-bible-database-design.md`](superpowers/specs/2026-12-02-bible-database-design.md) | Design for moving Bible text to a read-only SQLite `bible.db`: schema, verse keys shared across versions (`EST.4.17a`, the Daniel 3 remap), likes and progress that survive a version switch, licensing note. From the 2026-12-02 discussion. | Before changing how Bible text is stored or loaded, adding a version, or changing verse keys, likes or progress. |
| [`superpowers/plans/2026-12-02-bible-database.md`](superpowers/plans/2026-12-02-bible-database.md) | Implementation plan for `bible.db`: build script and versification snapshot, books domain keys and repository, app wiring, feed and plan changes, doc updates. | Before building or reviewing that work. |
| [`superpowers/plans/2026-12-01-reading-plan-screens.md`](superpowers/plans/2026-12-01-reading-plan-screens.md) | Implementation plan for those screens: domain helpers and tests, shared tree/artwork/progress components, plan page, shelves, Today card. | Before building or reviewing that work. |
| [`../src/data/plans/plan-groups.json`](../src/data/plans/plan-groups.json) · [`../scripts/validate-plans.mjs`](../scripts/validate-plans.mjs) | Reading-plan catalogue (groups of plans, French) and its validator (`npm run validate:plans`). Schema in features F16. Pure plan helpers are tested with `npm test` (Node's built-in runner, `*.test.ts` next to the file). | When adding or editing reading plans. |

## Source of truth

When documents disagree, the higher one wins:

1. `brand/foundations.md` — principles and commitments (non-negotiable)
2. `brand/design-system.md` — visual, motion, sound
3. `product/features.md` — behaviour and scope
4. `research/*` — background only; never a spec. The HTML mockups illustrate intent; where they differ from the spec (e.g. like counts shown, Together tab present), the spec wins.

## Glossary

| Term | Meaning | Defined in |
|---|---|---|
| Verse feed / Read | The full-screen, one-verse-per-screen vertical feed | features F3 |
| Scene | A full-screen background matched to the genre or moment of the text | design-system §3 |
| Context card | A short teaching card inserted every 6–10 verses | features F4 |
| Study sheet | Bottom sheet with Simply / Original word / Context / Cross-refs | features F5 |
| Day complete | The page that closes a reading-plan day: Oliva's celebration, a prompt to pause, «&nbsp;Terminé&nbsp;» and a quiet read-ahead link. Lire has no end page (was "Chapter end" until 2026-12-01) | features F6 |
| Title card | «&nbsp;On continue avec&nbsp;» / «&nbsp;Retour à&nbsp;» between chapters | design-system §8.2 |
| Like | The verse reaction, labelled «&nbsp;J'aime&nbsp;» | features F3 |
| Daily bread | The daily reading streak, with built-in Sabbath rest | features F8 |
| Oliva | The app, and its watercolor sprout companion that grows as you read | foundations §5, design-system §11 |
| Grove | A group's shared view of members' Olivas (1.1) | design-system §11.5, features F8 |
| Reading day | A day with at least one finished chapter — the north-star metric | foundations §1 |
| Oliva+ | The paid tier (depth and audio; Scripture always free) | features F14 |
| Detour | Reading away from the resume point (from VOTD, search, chips) | features F3 |
| Reading plan | A self-paced daily reading through part of the Bible, shelved in a plan group | features F16 |

## Conventions

- Book references use the 3-letter codes in `jnd.json` (e.g. `JHN.3.16`); `data/testaments.json` lists all 74, including the deuterocanonical books of the AELF version.
- Feature IDs (`F1`–`F15`) are stable; refer to them in tickets and commits.
- Every doc starts with YAML front matter: `title`, `status`, `updated`, `read-when`, `related`. Keep it current when editing.
- New documents go in the matching folder (`brand/`, `product/`, `engineering/`, `research/`) and get a row in the map above.
