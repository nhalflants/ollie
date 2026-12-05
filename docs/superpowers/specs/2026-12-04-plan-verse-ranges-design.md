---
title: Reading plans with verse ranges
status: implemented
updated: 2026-12-05
read-when: Before changing verse ranges in reading plans or the topic-plan catalogue.
related:
  - ../../product/features.md
  - ../../engineering/architecture.md
  - 2026-12-01-plan-reading-design.md
---

# Reading plans with verse ranges

## Requested outcome

A plan day can contain an ordered mixture of whole chapters and inclusive verse ranges, from one or several books. Add the group label **Courts et ciblés**, title **Thèmes et saisons**, containing **Du réconfort dans le deuil**, 10 days, 3 minutes per day. The names were translated into French at the user’s request on 2026-12-04; stable group and plan IDs are unchanged.

## Approach

Retain existing chapter strings and allow a structured range alongside them: `{ chapter: "JHN.11", from: "7", to: "36" }`. Each range stays within one chapter; a passage crossing chapters is represented by consecutive entries. Multiple separated ranges in one chapter are separate entries. String verse IDs support lettered verses without changing the existing canonical verse keys.

Alternatives considered: encode ranges as new reference strings (compact but needs an extra reference grammar), or expand every assignment to a list of verse keys (explicit but verbose and loses the distinction between a whole chapter and a selection). Structured ranges keep the existing catalogue readable and make validation straightforward.

## Catalogue

Stable group ID: `topics-and-seasons`. Stable plan ID: `comfort-in-grief`. Empty image uses the existing artwork fallback. Add a short caption and description that describe ten brief Scripture readings for times of grief without promising a particular emotional outcome. Keep the requested commitment of 3 minutes; the existing reading-time warning remains advisory.

| Day | Supplied reference | Stored chapter and bounds |
| --- | --- | --- |
| 1 | Psalm 34:15–22 | PSA.34, 16–23 |
| 2 | Psalm 32:1–11 | PSA.32, 1–11 |
| 3 | Lamentations 3:19–33 | LAM.3, 19–33 |
| 4 | John 11:7–36 | JHN.11, 7–36 |
| 5 | 2 Corinthians 1:3–11 | 2CO.1, 3–11 |
| 6 | Psalm 121:1–8 | PSA.121, 1–8 |
| 7 | 1 Thessalonians 4:13–18 | 1TH.4, 13–18 |
| 8 | 2 Corinthians 4:7–18 | 2CO.4, 7–18 |
| 9 | 1 Corinthians 15:50–58 | 1CO.15, 50–58 |
| 10 | Revelation 21:1–7 | REV.21, 1–7 |

Day 1 uses common English numbering, confirmed by the user. English Psalm 34:15–22 maps to the app's PSA.34.16–23 because its heading occupies verse 1. The user approved this mapping on 2026-12-04. All ranges and endpoints have been checked in both source versions. The other nine references need no shift.

## Le fruit de l’Esprit (2026-12-04)

Add `fruit-of-the-spirit` to the same shelf, titled **Le fruit de l’Esprit**, with a French caption and description. The user confirmed **10 days**, one passage per day in the supplied order, with **3 minutes per day**. The first request said nine days but listed ten passages; the confirmed duration includes every passage.

Every expected verse was checked against both JND and AELF in the source files and the actual `assets/bible/bible.db`. All references map directly; no numbering shifts are needed.

| Day | Canonical assignment |
| --- | --- |
| 1 | GAL.5:16–26 |
| 2 | 1CO.13:1–13 |
| 3 | JHN.15:1–11 |
| 4 | ROM.5:1–11 |
| 5 | COL.3:12–17 |
| 6 | EPH.4:25–32 |
| 7 | ROM.12:9–21 |
| 8 | LUK.16:10–13 |
| 9 | MAT.11:25–30 |
| 10 | 1CO.9:24–27 |

## Apprendre à prier and La semaine sainte (2026-12-05)

The topic shelf also contains `learning-to-pray` (**Apprendre à prier**, 10 days, 3 min/day) and `holy-week` (**La semaine sainte**, 8 days, 4 min/day). Each day has one inclusive passage. The French titles, captions and descriptions follow the app's voice; the stable IDs are English slugs. The plans are self-paced, including La semaine sainte.

| Day | Apprendre à prier: supplied → stored |
| --- | --- |
| 1 | Matthew 6:5–15 → MAT.6:5–15 |
| 2 | Luke 11:1–13 → LUK.11:1–13 |
| 3 | 1 Samuel 1:9–20 → 1SA.1:9–20 |
| 4 | Psalm 51:1–17 → PSA.51:3–19 |
| 5 | Nehemiah 1:1–11 → NEH.1:1–11 |
| 6 | Psalm 13:1–6 → PSA.13:2–6 |
| 7 | Daniel 9:1–19 → DAN.9:1–19 |
| 8 | Matthew 26:36–46 → MAT.26:36–46 |
| 9 | John 17:1–26 → JHN.17:1–26 |
| 10 | Ephesians 3:14–21 → EPH.3:14–21 |

Psalm 51's heading occupies verses 1 and 2 in JND, while AELF starts its text at verse 3. English verse 1 (“Have mercy on me”) is therefore stored as verse 3, and English verse 17 (“a broken spirit”) as verse 19. Psalm 13's heading occupies JND verse 1; both versions start the prayer at verse 2. Their verse 6 combines the closing trust and song that many English editions print as verses 5 and 6. The stored range covers the whole requested prayer in both versions.

| Day | La semaine sainte: supplied → stored |
| --- | --- |
| 1 | Mark 11:1–11 → MRK.11:1–11 |
| 2 | Mark 11:12–15 → MRK.11:12–15 |
| 3 | Mark 12:28–44 → MRK.12:28–44 |
| 4 | Mark 14:1–11 → MRK.14:1–11 |
| 5 | Luke 22:7–23 → LUK.22:7–23 |
| 6 | Mark 14:32–52 → MRK.14:32–52 |
| 7 | Luke 23:26–49 → LUK.23:26–49 |
| 8 | John 20:1–18 → JHN.20:1–18 |

Every stored endpoint was checked against both JND and AELF and the read-only `assets/bible/bible.db`. The catalogue validator checks that each assigned range exists in both versions.

## La paix pour les cœurs inquiets and Le sermon sur la montagne (2026-12-05)

Add `peace-for-anxious-hearts` (**La paix pour les cœurs inquiets**, 17 days, 3 min/day) and `sermon-on-the-mount` (**Le sermon sur la montagne**, 7 days, 3 min/day) to the same shelf. Each day has one inclusive passage in the requested order. The French captions and descriptions invite reflection without promising relief from anxiety.

| Day | La paix pour les cœurs inquiets |
| --- | --- |
| 1 | GEN.3:1–15 |
| 2 | GAL.4:4–7 |
| 3 | DEU.18:15–19 |
| 4 | ACT.3:17–26 |
| 5 | 2SA.7:8–17 |
| 6 | LUK.1:26–38 |
| 7 | MAT.1:18–25 |
| 8 | PSA.23:1–6 |
| 9 | MAT.6:25–34 |
| 10 | PHP.4:4–9 |
| 11 | ISA.41:8–13 |
| 12 | PSA.46:2–12 |
| 13 | JHN.14:1–27 |
| 14 | 1PE.5:6–11 |
| 15 | PSA.139:1–18 |
| 16 | ISA.43:1–7 |
| 17 | ROM.8:28–39 |

English Psalm 46:1–11 maps to `PSA.46.2–12`: JND stores the heading as verse 1 and AELF begins its text at verse 2. Psalm 23:1–6 and Psalm 139:1–18 use the requested numbers in both versions. All other passages map directly.

| Day | Le sermon sur la montagne |
| --- | --- |
| 1 | MAT.5:1–12 |
| 2 | MAT.5:13–26 |
| 3 | MAT.5:27–48 |
| 4 | MAT.6:1–18 |
| 5 | MAT.6:19–34 |
| 6 | MAT.7:1–14 |
| 7 | MAT.7:15–29 |

Every verse in these stored ranges was checked against both JND and AELF in `assets/bible/bible.db`.

## Domain and saved progress

Introduce a shared reading-passage type in the books domain, since both the generic reader and plans consume it. Pure helpers identify its chapter, select verses in repository order, and build a stable assignment key. A whole chapter retains its existing key (`JHN.1`); a range uses a distinct key such as `JHN.11:7-36`.

Plan completion continues to store assignment key → completion time in `done`. Existing chapter entries retain their meaning and the `oliva.plans.v1` storage shape stays compatible. Completing one range never completes another range in the same chapter. Repeated identical assignments share completion, as existing repeated chapter assignments do; separate rereading occurrences are outside this change.

Current day, completion counts, next assignment and progress labels use assignment keys. Resume must match both the chapter and the assigned bounds; a resume outside the day opens its first unfinished assignment. Two disjoint ranges of the same chapter must reopen the correct range. Labels include bounds, for example “Jean 11:7–36”.

## Reader and completion

The generic reading session accepts passages. Lire supplies whole chapters as before. Each passage loads one chapter and exposes only its selected verses to the pager, scrubber and position counter. Selection preserves verse IDs, canonical keys and displayed labels. The counter measures the assigned selection (for example 1 of 8), while the Scripture reference retains its actual verse number.

Forward and backward transitions follow assignment order, including multiple selections of the same chapter and selections across books. The final assignment ends immediately after its last selected verse with the existing day-complete page. No verse outside the selection is reachable by paging or scrubbing within that session.

Arriving on the end page completes the day's assignments for this plan and merges only their selected verse IDs into Bible read progress. Add a batch operation for marking specified verse IDs so completion does not write storage once per verse. Whole chapters still mark every verse read. Partial ranges must not mark the rest of their chapter finished. Streak encounters still require the existing dwell timer; completing a day does not fabricate encounters. Plan reading keeps its own resume and never moves Lire's bookmark.

Change the reflection prompt from “dans ce chapitre” to “dans cette lecture” so it fits ranges and days containing several chapters. No new layout, assets, dependencies or navigation routes are needed.

## Validation and failures

The catalogue validator accepts chapter strings or range objects with a chapter and both bounds. Reject malformed IDs, unknown chapters, missing endpoints in either version, reversed bounds, and empty selections. Compare the endpoints using each version's actual verse order, including lettered IDs. Estimate words using only the selected verses. Retain all existing plan/group checks.

The app must not expand an invalid range to a full chapter. Catalogue validation is a required gate before shipping bundled content.

## Files in scope

Oliva project: `src/data/plans/plan-groups.json`; books types, pure helpers, public exports and progress; plans types, helpers and store comments; the shared verse feed and plan session; the day-complete prompt; `scripts/validate-plans.mjs`; focused tests beside these modules. Update features F3/F6/F16, architecture vocabulary, the plan-reading spec, and the documentation index to match.

## Verification

Cover inclusive boundaries, one-verse and lettered ranges, separated ranges in one chapter, cross-book assignment order, out-of-range resume, completion isolation, existing saved chapter progress, and partial Bible progress. Verify the feed ends at the selected last verse, and forward/backward cursor transitions stay within selections. Exercise validator failures with temporary catalogues. Run the full existing test suite, catalogue validation, lint and typecheck.
