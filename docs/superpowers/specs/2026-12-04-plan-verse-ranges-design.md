---
title: Reading plans with verse ranges
status: implemented
updated: 2026-12-04
read-when: Before implementing verse ranges in reading plans or the Comfort in grief plan.
related:
  - ../../product/features.md
  - ../../engineering/architecture.md
  - 2026-12-01-plan-reading-design.md
---

# Reading plans with verse ranges

## Requested outcome

A plan day can contain an ordered mixture of whole chapters and inclusive verse ranges, from one or several books. Add the group label **Short and focused**, title **Topic and Seasons**, containing **Comfort in grief**, 10 days, 3 minutes per day. Preserve these English names as explicitly requested, although the rest of the app is French.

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
