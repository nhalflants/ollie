---
title: Reading plans — Discover shelves, plan page, Today card (implementation plan)
status: implemented 2026-12-01
updated: 2026-12-01
read-when: Before building or reviewing the plan screens.
related:
  - docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md # the spec
  - docs/product/features.md # F2, F9, F16
---

# Reading plan screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show reading plans as shelves in Découvrir, give each plan its own page (start, follow, restart, leave), and show the most recent running plan with its growing tree in Aujourd'hui.

**Architecture:** All plan logic is pure functions in `src/domains/plans/utils.ts`, tested with Node's built-in runner. Shared, product-free UI (tree, artwork, progress bar) goes in `src/components/`. Each screen is a feature view (`features/discover`, `features/plan`, `features/today`) rendered by a thin route. The plan page is a root-stack route, so both tabs can open it.

**Tech Stack:** Expo SDK 58, Expo Router (NativeTabs + native Stack), expo-image, React Native, TypeScript, `node --test` with `--experimental-strip-types` (Node 22).

**Spec:** `docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md`

## Global Constraints

- **The feed is not touched.** No change under `src/features/read/`. There is no reading button on the plan page.
- **Copy is French, *tu*.** Never "behind", "missed", "late", "en retard", "rattraper" or "manqué". No calendar dates for plan days, nothing shown in red, and no locks on future days.
- **Semantic tokens only** (`useColors()`, `spacing`, `radius`, `type`). Never hard-code a color.
- **Imports flow** `app → features → domains / components → theme`. Components never import from features or domains. Outside a domain, import `@/domains/plans`, never its files.
- **The plan tree** uses only `oliva-growth-1-seed`, `-2-sprout`, `-3-seedling`, `-4-flourishing` and `-5-flourishing`. Never use `oliva-growth-4-oliva` or `oliva-growth-5-grown`.
- **Exact copy:**
  - card meta: « 21 jours · 5 min par jour » / « Jour 5 sur 21 » / « Terminé »
  - plan page: « Plan terminé », « Commencer », « Quitter ce plan », « Recommencer »
  - leave confirmation: title « Quitter ce plan ? », message « Ta progression repartira du jour 1 si tu le recommences. », buttons « Quitter » / « Annuler »
  - restart confirmation: « Recommencer depuis le jour 1 ? »
  - unknown id: « Ce plan n'existe plus. »
  - Discover: shelf title « En cours »
  - Today: « Continuer », « 1 autre plan » / « N autres plans »
- Run `npx expo lint` and `npx tsc --noEmit` before calling any task done (AGENTS.md).

## Review Focus

1. **A started plan that's no longer in the catalogue** (removed by a content update): it's skipped everywhere and nothing crashes. Covered by the `runningPlans` test in Task 1.
2. **A plan whose days are all done but `finishedAt` is null** (a content update shortened it): it shows as finished, never « Jour null sur 21 ». Covered by the `planStatus` test in Task 1.
3. **Two plans with the same `updatedAt`:** Today's pick is stable between renders. The tie-break on plan id is tested in Task 1.
4. **Finishing a plan or leaving it while the page is open:** the page, the Découvrir card and Today update without a reload, because they subscribe to the store. Checked in the Simulator in Tasks 3 and 5.
5. **Dynamic Type at AX5:** card titles and captions wrap instead of being cut off. Checked in the Simulator in Tasks 4 and 5.

---

### Task 1: Plan domain — `updatedAt`, status, tree stage, running plans, tests

**Files:**
- Modify: `package.json` (scripts), `tsconfig.json` (compilerOptions)
- Modify: `src/domains/plans/types.ts`, `src/domains/plans/store.ts`, `src/domains/plans/utils.ts`, `src/domains/plans/index.ts`
- Test: `src/domains/plans/utils.test.ts`
- Docs: `docs/product/features.md` (F16), `docs/README.md` (plan-groups row)

**Interfaces:**
- Produces, from `@/domains/plans`:
  - `type PlanProgress = { startedAt: string; done: Record<string, string>; finishedAt: string | null; updatedAt: string }`. It moves to `types.ts`, and `store.ts` re-exports nothing new.
  - `type PlanStatus = "not-started" | "running" | "finished"`
  - `type TreeStage = 1 | 2 | 3 | 4 | 5`
  - `planStatus(plan: ReadingPlan, progress: PlanProgress | undefined): PlanStatus`
  - `treeStage(plan: ReadingPlan, progress: PlanProgress): TreeStage`
  - `runningPlans(progress: Record<string, PlanProgress>, lookup: (id: string) => ReadingPlan | undefined): { plan: ReadingPlan; progress: PlanProgress }[]`
  - `formatPlanLength(plan: ReadingPlan): string`
  - `dayChapters(refs: string[], bookName: (code: string) => string): string`. It's shared by the plan page and Today, so it lives in the domain (architecture rule 4).
  - `migrateProgress(entry: PlanProgress | (Omit<PlanProgress, "updatedAt"> & { touchedAt?: string; updatedAt?: string })): PlanProgress`
  - Existing exports stay: `currentDay`, `completedDays`, `nextChapter`, `isPlanComplete`, `planChapters`, `planStore`, `usePlanStore`, `getPlan`, `planGroups`.

- [ ] **Step 1: Set up the test runner**

  - In `package.json`, add the script `"test": "node --test --experimental-strip-types \"src/**/*.test.ts\""`.
  - In `tsconfig.json` `compilerOptions`, add `"allowImportingTsExtensions": true`. Tests import `./utils.ts` with the extension, as Node requires, and this is valid because Expo's base config sets `noEmit`.

- [ ] **Step 2: Write the failing tests** in `src/domains/plans/utils.test.ts`

  - Use `node:test` and `node:assert/strict`.
  - Import from `./utils.ts`. `utils.ts` keeps type-only imports so it runs in plain Node.
  - Build a fixture plan inline, not from the JSON: `id "p"`, `duration 21`, `commitment 5`, `days` = `JHN.1` … `JHN.21`, one chapter a day. Add a helper `doneThrough(n)` that marks `JHN.1`…`JHN.n` done.

  Tests:
  - `planStatus`:
    - `undefined` → `"not-started"`
    - `doneThrough(4)` with `finishedAt: null` → `"running"`
    - `finishedAt` set → `"finished"`
    - `doneThrough(21)` with `finishedAt: null` → `"finished"` (Review Focus 2)
  - `treeStage` over 21 days, as `completedDays → stage`:
    - 0 → 1, 5 → 1, 6 → 2, 10 → 2, 11 → 3, 15 → 3, 16 → 4, 20 → 4
    - `finishedAt` set → 5
    - `doneThrough(21)` without `finishedAt` → 5
  - `treeStage` for a 5-day plan: completedDays 0, 1, 2, 3, 4 → stages 1, 1, 2, 3, 4.
  - `runningPlans`:
    - With entries for `"a"` (updatedAt `…T09`), `"b"` (`…T10`), `"c"` (finished) and `"gone"` (lookup returns `undefined`), the ids come back as `["b", "a"]`.
    - With `"a"` and `"b"` at the same `updatedAt`, they come back as `["a", "b"]` (tie-break by id ascending; Review Focus 1 and 3).
  - `formatPlanLength`:
    - fixture → `"21 jours · 5 min par jour"`
    - a 1-day plan with commitment 1 → `"1 jour · 1 min par jour"`
  - `dayChapters`, with a fake `bookName` that maps `JHN` → `"Jean"`:
    - `["JHN.3"]` → `"Jean 3"`
    - `["JHN.5", "JHN.6"]` → `"Jean 5, Jean 6"`
  - `migrateProgress`:
    - `{ startedAt: S, done: {}, finishedAt: null, touchedAt: T }` → `updatedAt === T`, and no `touchedAt` key
    - no `touchedAt` and no `updatedAt` → `updatedAt === S`
    - `updatedAt: U` → unchanged

- [ ] **Step 3: Run the tests and check they fail**

  Run: `npm test`
  Expected: FAIL, with `planStatus` (and the others) not exported.

- [ ] **Step 4: Implement**

  - Move `PlanProgress` into `types.ts`, with `touchedAt` renamed to `updatedAt` and the same doc comment.
  - Add `PlanStatus`, `TreeStage` and the six functions to `utils.ts`:
    - `planStatus` returns `"finished"` when `finishedAt` is set or `isPlanComplete` is true.
    - `treeStage` returns 5 when the status is `"finished"`, otherwise `1 + Math.min(3, Math.floor(completedDays / plan.duration * 4))`.
    - `runningPlans` keeps the entries whose plan exists and whose status is `"running"`, sorts by `updatedAt` descending, then by id ascending.
    - `formatPlanLength` uses "jour" when there's 1 day and "jours" otherwise.
  - In `store.ts`:
    - `load()` maps every saved entry through `migrateProgress`.
    - `start` and `recordChapterFinished` write `updatedAt`.
  - Export the new names from `index.ts`.

- [ ] **Step 5: Run the tests and check they pass**

  Run: `npm test && npx tsc --noEmit && npx expo lint && npm run validate:plans`
  Expected: all tests pass, and the other three commands report no errors.

- [ ] **Step 6: Update the docs**

  - F16: `updatedAt` in the Progress bullet; tree stages and their formula; entry points marked as designed, with a link to the spec.
  - `docs/README.md`: mention `npm test` in the plan-groups row (the spec and plan rows already exist).

- [ ] **Step 7: Commit** with the message `feat(plans): add plan status, tree stage and running plans`

---

### Task 2: Shared UI — PlanTree, PlanArtwork, ProgressBar

**Files:**
- Create: `src/components/plan-tree.tsx`, `src/components/plan-artwork.tsx`, `src/components/progress-bar.tsx`

**Interfaces:**
- Consumes: nothing from domains. These are product-free components that take plain props.
- Produces:
  - `PlanTree({ stage, size }: { stage: 1 | 2 | 3 | 4 | 5; size: number })`
    - an `expo-image` of the matching faceless growth painting, square `size` pt
    - `accessible={false}`, decorative
    - a static `require()` map of the five assets listed in Global Constraints
  - `PlanArtwork({ image, height }: { image: string; height: number })`
    - looks up `image` in a `PLAN_IMAGES: Record<string, ImageSource>` map, empty for now
    - fallback: a `bg.inset` panel, `radius.md`, `borderCurve: "continuous"`, with `PlanTree` stage 5 centered at `height * 0.6`
  - `ProgressBar({ value, accessibilityLabel }: { value: number; accessibilityLabel: string })`
    - `value` is clamped to 0–1
    - 4 pt tall, `thread.track` track, `accent.primary` fill, `radius.pill`
    - `accessibilityRole="progressbar"` with `accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}`

- [ ] **Step 1: Implement the three components**

  There's no React Native test runner in the project, so these are checked by type, lint and on screen in Tasks 3–5.

- [ ] **Step 2: Typecheck and lint**

  Run: `npx tsc --noEmit && npx expo lint`
  Expected: no errors.

- [ ] **Step 3: Commit** with the message `feat(plans): add plan tree, artwork and progress bar components`

---

### Task 3: Plan page

**Files:**
- Create: `src/app/plan/[id].tsx` (route; renders `PlanView`)
- Modify: `src/app/_layout.tsx`
- Create: `src/features/plan/components/plan-view.tsx`, `src/features/plan/components/day-list.tsx`, `src/features/plan/utils/day-label.ts`
- Test: `src/features/plan/utils/day-label.test.ts`
- Docs: `docs/engineering/architecture.md` (add `features/plan`, `features/discover`, `features/today` to the layout tree)

**Interfaces:**
- Consumes:
  - Task 1: `getPlan`, `usePlanStore`, `planStore.start`, `planStore.leave`, `planStatus`, `treeStage`, `currentDay`, `completedDays`, `formatPlanLength`, `dayChapters`
  - Task 2: `PlanTree`, `PlanArtwork`, `ProgressBar`
  - `getBook(code).name` from `@/domains/books`
- Produces:
  - Route `/plan/[id]`; open it with `router.push({ pathname: "/plan/[id]", params: { id } })`
  - `dayAccessibilityLabel(day: number, chapters: string, state: "done" | "current" | "later"): string`

- [ ] **Step 1: Write the failing tests** in `day-label.test.ts`

  The tests import `./day-label.ts`.
  - `dayAccessibilityLabel(3, "Jean 3", "done")` → `"Jour 3, Jean 3, lu"`
  - `"current"` → `"Jour 3, Jean 3, à lire aujourd'hui"`
  - `"later"` → `"Jour 3, Jean 3"`

- [ ] **Step 2: Run the tests and check they fail**

  Run: `npm test`
  Expected: FAIL, because `day-label.ts` doesn't exist.

- [ ] **Step 3: Implement `day-label.ts`, then the page**

  - Root layout: add `<Stack.Screen name="plan/[id]" options={{ headerShown: true, headerTransparent: true, title: "", headerBackButtonDisplayMode: "minimal" }} />`.
  - `PlanView({ id }: { id: string })` reads the plan's entry with `usePlanStore((s) => s.progress[id])`. That returns a stable reference, so the page re-renders when the entry changes (Review Focus 4).
  - Layout and states exactly as in the spec's "Plan page" section:
    - progress block: tree 96 pt
    - days list: done = check in `state.success`, current = accent dot and medium weight, later = tertiary text
    - leave and restart confirm with `Alert.alert`, using the exact copy
    - unknown id: « Ce plan n'existe plus. »
  - Days list rows are not tappable in this step.

- [ ] **Step 4: Run the tests and the checks**

  Run: `npm test && npx tsc --noEmit && npx expo lint`
  Expected: all pass.

- [ ] **Step 5: Check in the Simulator**

  Temporarily push `/plan/start-with-john` from Découvrir's placeholder, then:
  - « Commencer » shows the seed, « Jour 1 sur 21 » and an empty bar.
  - Read JHN 1 to its end page in Lire, come back: Jour 1 is checked.
  - « Quitter ce plan » → « Annuler » keeps the plan; « Quitter » shows « Commencer » again.
  - `/plan/nope` shows « Ce plan n'existe plus. ».

  Remove the temporary push afterwards.

- [ ] **Step 6: Update the architecture doc and commit**

  - `architecture.md`: add the three feature folders to the layout tree.
  - Commit message: `feat(plans): add plan page`

---

### Task 4: Découvrir shelves

**Files:**
- Modify: `src/app/(tabs)/discover/index.tsx` (renders `DiscoverView`)
- Create: `src/features/discover/components/discover-view.tsx`, `plan-shelf.tsx`, `plan-card.tsx`, `src/features/discover/utils/plan-meta.ts`
- Test: `src/features/discover/utils/plan-meta.test.ts`
- Docs: `docs/product/features.md` F9

**Interfaces:**
- Consumes: Task 1 (`planGroups`, `getPlan`, `usePlanStore`, `runningPlans`, `planStatus`, `currentDay`, `formatPlanLength`), Task 2 (`PlanArtwork`), Task 3 (the route `/plan/[id]`)
- Produces:
  - `planMeta(plan: ReadingPlan, progress: PlanProgress | undefined): string`
  - `planCardAccessibilityLabel(plan: ReadingPlan): string`

- [ ] **Step 1: Write the failing tests** in `plan-meta.test.ts`

  Use the same 21-day fixture shape as Task 1.
  - `planMeta`:
    - not started → `"21 jours · 5 min par jour"`
    - `doneThrough(4)` → `"Jour 5 sur 21"`
    - finished → `"Terminé"`
  - `planCardAccessibilityLabel` → `"Commencer par Jean, 21 jours, 5 minutes par jour"` (fixture title `"Commencer par Jean"`)

- [ ] **Step 2: Run the tests and check they fail**

  Run: `npm test`
  Expected: FAIL, because `plan-meta.ts` doesn't exist.

- [ ] **Step 3: Implement**

  - `DiscoverView`:
    - The « En cours » shelf comes first, only when `runningPlans(...)` is non-empty.
    - Then one `PlanShelf` per group, with `label` as the eyebrow and `title` as the heading.
    - Each shelf is a horizontal `ScrollView`, with `layout.screenMargin` side padding and `spacing.md` between cards.
  - `PlanCard`:
    - about 260 pt wide, the `Card` surface, `PlanArtwork` about 150 pt tall
    - then the title, the caption (secondary text, up to 2 lines) and the `planMeta` line
    - it's a whole-card `PressableScale` that pushes `/plan/[id]`
  - Remove the « Bientôt ici » placeholder.

- [ ] **Step 4: Run the tests and the checks**

  Run: `npm test && npx tsc --noEmit && npx expo lint`
  Expected: all pass.

- [ ] **Step 5: Check in the Simulator**

  - With no plan started: one shelf, « Pour les nouveaux lecteurs » / « Recommandé pour débuter », with the John card showing « 21 jours · 5 min par jour ».
  - Start the plan from its page and go back: « En cours » appears, and both cards show « Jour 1 sur 21 ».
  - At the AX5 text size, the titles wrap and are never cut off (Review Focus 5).
  - In dark mode, the fallback panel is readable.

- [ ] **Step 6: Update F9 and commit**

  - F9: the plan shelves replace "Start here" as Découvrir's starting points; the « En cours » shelf.
  - Commit message: `feat(plans): show plan shelves in Discover`

---

### Task 5: Aujourd'hui plan card

**Files:**
- Modify: `src/app/(tabs)/today/index.tsx` (renders `TodayView`)
- Create: `src/features/today/components/today-view.tsx`, `active-plan-card.tsx`, `src/features/today/utils/plan-card-labels.ts`
- Test: `src/features/today/utils/plan-card-labels.test.ts`
- Docs: `docs/product/features.md` F2 item 5

**Interfaces:**
- Consumes: Task 1 (`runningPlans`, `getPlan`, `usePlanStore`, `currentDay`, `completedDays`, `nextChapter`, `treeStage`, `dayChapters`), Task 2 (`PlanTree`, `ProgressBar`), Task 3 (`/plan/[id]`)
- Produces:
  - `otherPlansLabel(count: number): string | null`
  - `dayEyebrow(day: number, duration: number): string`

- [ ] **Step 1: Write the failing tests** in `plan-card-labels.test.ts`

  - `otherPlansLabel`: 0 → `null`, 1 → `"1 autre plan"`, 2 → `"2 autres plans"`
  - `dayEyebrow(5, 21)` → `"JOUR 5 SUR 21"`

- [ ] **Step 2: Run the tests and check they fail**

  Run: `npm test`
  Expected: FAIL, because `plan-card-labels.ts` doesn't exist.

- [ ] **Step 3: Implement**

  - `TodayView` keeps the current placeholder card and « Reprendre la lecture » button.
  - It adds `ActivePlanCard` above them when `runningPlans(...)[0]` exists, and renders nothing for plans otherwise.
  - `ActivePlanCard`, laid out as in the spec sketch:
    - the eyebrow, the title, then `dayChapters(...)` + « · {commitment} min »
    - a `ProgressBar` with label « Jour 5 sur 21 »
    - a `PlanTree` at 64 pt on the right
    - a primary `Button` « Continuer »
    - the card tap and « Continuer » both push `/plan/[id]`
  - Below the card, a quiet link with `otherPlansLabel(running.length - 1)`. It switches to the Découvrir tab: try `router.navigate("/discover")` and confirm it selects the tab with NativeTabs.

- [ ] **Step 4: Run the tests and the checks**

  Run: `npm test && npx tsc --noEmit && npx expo lint`
  Expected: all pass.

- [ ] **Step 5: Check in the Simulator**

  - With no plan: no card.
  - Start John: the card shows « JOUR 1 SUR 21 », « Jean 1 · 5 min » and the seed.
  - Start a second plan (temporarily add a 2-day test plan to the JSON; don't commit it): the most recently started plan is shown, with « 1 autre plan » opening Découvrir.
  - Leave the shown plan from its page: Today switches to the other plan without a reload (Review Focus 4).
  - AX5 check (Review Focus 5).

- [ ] **Step 6: Update F2 and commit**

  - F2 item 5: the plan card as built.
  - Commit message: `feat(plans): show the active plan in Today`
