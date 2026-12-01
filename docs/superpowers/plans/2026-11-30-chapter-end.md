# Chapter End and Chapter Transitions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Selah slide with a quieter chapter-end page where Oliva celebrates, and move between chapters with the fade title-card transitions from the mockup («&nbsp;On continue avec&nbsp;» going forward, «&nbsp;Retour à&nbsp;» going back).

**Architecture:**
- **One chapter at a time.** The feed holds only the current chapter: its verses plus its end page.
- **Changing chapter** fades the feed out and shows a title card. Behind the card, the feed swaps to the new chapter (remounting the `FlatList` at the right index), then fades back in.
- **Going back** is a deliberate pull down on verse 1.
- **Going forward** is the Continue button, or a deliberate pull up past the end page.
- **Code layout:** decisions that need no rendering (building the feed, reading a pull, the timelines) live in small plain TypeScript modules, kept apart from the animated components.
- **No automated tests.** Each task is verified by typecheck and lint, and the whole feature in the iOS Simulator (Task 7).

**Tech Stack:**
- Expo SDK 58, React Native 0.88, Expo Router `NativeTabs`
- Reanimated 4.7 (`.get`/`.set`, `withTiming`, `withDelay`)
- `react-native-worklets` `scheduleOnRN`
- `expo-haptics` and `expo-image`
- `react-native-svg`: the only new dependency, used to draw the ring stroke. It's bundled in Expo Go, so no development build is needed.

**Spec:** the interactive mockup in [`docs/research/chapter-end/index.html`](../../research/chapter-end/index.html) (version 3: approved design with the real Oliva sprite), plus the decisions below.

### Approved design (2026-11-30)

The user approved the motion in both directions and the page with these changes:
- **Always the finished state.** The end page always shows «&nbsp;Chapitre terminé&nbsp;» with a full ring. There's no «&nbsp;n versets lus sur N&nbsp;» line.
- **No like echo.**
- **Oliva replaces the check mark.** Oliva plays the celebration sprite once, inside the ring, then rests on the last frame.
- **One button only:** «&nbsp;Continuer vers {Livre} {Ch+1}&nbsp;». There's no «&nbsp;J’ai fini pour aujourd’hui&nbsp;» and no «&nbsp;À demain.&nbsp;» state.
- **No text field.** The reflection card is text only.
- **The word «&nbsp;Selah&nbsp;» goes everywhere:** in-app copy, file names, types, keys and docs.
- **No Jest and no automated tests.**

**The sprite delivered in `assets/images/oliva/celebration/`:**

| | |
|---|---|
| Files | `oliva-celebration-512.png` + `.json` and `oliva-celebration-768.png` + `.json` (sheet and atlas) |
| Frames | 24, in a 6 × 4 grid, row by row, not trimmed or rotated |
| Timing | 41–42 ms per frame, 1,000 ms in total |
| Frame tag | `celebrate-to-apex`, playing forward |
| Sheet size | 3072 × 2048 (512 px frames) and 4608 × 3072 (768 px frames) |

**Which resolution the app bundles: only the 512 sheet.**
- The sprite shows at **120 pt**, which needs 360 px frames at @3x. 512 px frames cover that with room to spare.
- Decoded in memory, the 768 sheet takes about 57 MB, against about 25 MB for the 512 sheet.
- The 768 files stay in the repo as source art. Metro bundles only the files the code `require()`s.
- The 768 sheet would be needed only if Oliva were shown at 171 pt or larger.

**Do we still need `sprites.ts`? No.** The atlas JSON that comes with the sheet already describes the animation: frame size, grid, frame count and durations. The end page imports the sheet and its atlas directly and passes them to one generic `SpriteSheet` component. A registry can come later, if several screens end up sharing sprites.

**Approaches considered** for feed structure (one chapter per list was chosen in the brainstorm, and the user approved the motion it enables):

| Approach | What it means | Verdict |
|---|---|---|
| A. One chapter per list (chosen) | Each chapter is its own short list (at most 177 items). The title card hides the swap. Going back never shows an end page. | Chosen |
| B. One list for the whole book, with an overlay | The book stays as one list of 1,582 items. The title card plays over it while it scrolls. | Rejected: the hop back over the end page stays, and the fades fight the native scroll. |
| C. A separate route per chapter | Each chapter is its own Expo Router screen. | Rejected: it piles up history, can't hold the title card, and breaks resume and the tabs. |

**Approaches considered** for sprite playback:

| Approach | What it means | Verdict |
|---|---|---|
| A. One sheet, moved inside a clipped frame (chosen) | The UI thread picks the frame from a shared value and moves the sheet with `transform`. | Chosen: one image to decode, no React re-renders, uses the files as delivered. |
| B. 24 separate images, toggled by opacity | Each frame is its own image, and the visible one is switched. | Rejected: the sheet would need splitting, there would be 24 image views, and it's no smoother. |
| C. Lottie or Rive | A vector animation format. | Rejected: the art is raster watercolor, and it would add a dependency. |

## Global Constraints

- **One new dependency:** `react-native-svg`, installed with `npx expo install react-native-svg`. Don't add anything else. Jest was never installed, so there's nothing to remove.
- **Colors** come only through `useColors()`. No hex values outside `src/theme/`.
- **Keys.** Book references use the 3-letter codes. A verse key is `GEN.1.3`, the end page key is `GEN.1.end`, and its feed item type is `"chapterEnd"`.
- **French copy, verbatim:**

  | Where | Text |
  |---|---|
  | Eyebrow | «&nbsp;Chapitre terminé&nbsp;» |
  | Title | `{bookName} {chapter}` |
  | Card line 1 | «&nbsp;Prends le temps de respirer.&nbsp;» |
  | Card line 2 | «&nbsp;Qu’est-ce qui t’a marqué dans ce chapitre ?&nbsp;» |
  | Teaser | «&nbsp;À suivre · {first verse of the next chapter}&nbsp;», on one line, cut off with an ellipsis |
  | Button | «&nbsp;Continuer vers {bookName} {chapter + 1}&nbsp;» |
  | Forward card | «&nbsp;On continue avec&nbsp;» / `{bookName} {chapter + 1}` |
  | Back card | «&nbsp;Retour à&nbsp;» / `{bookName} {chapter − 1}` |

  Use typographic apostrophes (’), and non-breaking spaces before «&nbsp;?&nbsp;» and inside «&nbsp;».
- **Motion values (ms):**

  | Move | Values |
  |---|---|
  | Going forward | out 260, cardIn 380, hold 900, cardOut 320 |
  | Going back | out 200, cardIn 260, hold 380, cardOut 220, in 240 |
  | End page arrival | ring 900, then the sprite (its atlas duration, 1,000), then pause 200, then stagger 140 |

  - The title fades in (320 ms) as the sprite starts.
  - The card drifts 12 pt: up when going forward, down when going back.
  - Easing: `easing.out` = `bezier(0.23, 1, 0.32, 1)`. The sprite advances linearly.
- **End page sizes:**
  - Ring: 136 pt, 3 pt stroke, `accent.primary`.
  - Sprite: 120 pt, centered in the ring.
- **Pull thresholds:**
  - 110 pt of overscroll past the end page to continue.
  - 90 pt of overscroll above verse 1 to go back.
- **Reduce Motion:**
  - Opacity changes only: no drift, no scale, and no sprite playback. Oliva fades in on the last frame over 200 ms.
  - The title card still shows. Every phase is halved except the hold.
- **Haptics.** One success notification at the moment the sprite starts. No haptics during title cards.
- **The sprite plays once per arrival and never loops** (design-system §8.3).
- **Before calling it done:** `npx tsc --noEmit` and `npx expo lint` must pass (AGENTS.md).
- **Docs:** any change to behavior or design updates the matching doc in the same change. New files are added to the `docs/README.md` map.

## Review Focus

Each item below is checked by hand in Task 7. There are no automated tests.

1. **Input during a transition.**
   - Expected: tapping Continue twice, pulling, or tapping while the title card shows must not start a second transition or skip the card.
   - Guarded by `releaseIntent` returning `null` while `busy` (Task 2), and by `pointerEvents` plus the `busy` check in `run` (Task 5).
2. **Genesis 1:1 and Genesis 50.**
   - Expected: pulling down on 1:1 only bounces. Genesis 50's end page has no teaser and no button, and pulling up there only bounces.
   - Guarded by `neighborChapter` returning `null` (Task 1) and `releaseIntent` checking `hasPrev`/`hasNext` (Task 2).
3. **A light pull or a flick past the end page.**
   - Expected: it bounces back. Only a firm pull continues.
   - Guarded by the 110 pt threshold, read at release from `contentOffset` (Task 2).
4. **Arriving at the end page a second time** (pull down to the last verse, then up again).
   - Expected: it shows Oliva on the last frame at once, with no replay and no second haptic.
   - Guarded by the `played` set (Task 5) and `SpriteSheet play={false}` (Task 3).
5. **The sprite's first frame.**
   - Expected: Oliva must not flash empty, or show the whole sheet, before frame 0.
   - Guarded by:
     - the clipping view;
     - the sheet being mounted with the slide, which the `FlatList` window renders two pages ahead;
     - `transition={null}` on the image so expo-image doesn't cross-fade.

---

## File Structure

| File | Change | Responsibility |
|---|---|---|
| `src/features/read/chapter-feed.ts` | Create (replaces `feed-items.ts`) | Builds one chapter's items, finds the neighboring chapters and the start position |
| `src/features/read/chapter-transition.ts` | Create | Pure functions: `releaseIntent` (a pull → back, continue or nothing) and `transitionTimeline` (ms per phase) |
| `src/theme/motion.ts` | Modify | Adds the `chapterMotion` tokens |
| `src/features/oliva/sprite-sheet.tsx` | Create | `SpriteSheet`: plays a sheet plus its atlas once on the UI thread, then holds the last frame |
| `package.json` | Modify | Adds `react-native-svg` (Task 4) |
| `src/features/read/chapter-end-slide.tsx` | Create via `git mv selah-slide.tsx` | The end page and its arrival choreography |
| `src/features/read/chapter-title-card.tsx` | Create | The eyebrow-and-title overlay, driven by shared values |
| `src/features/read/use-chapter-transition.ts` | Create | Hook that owns the shared values and runs a forward or back transition, calling `swap()` while everything is hidden |
| `src/features/read/verse-feed.tsx` | Modify | Chapter state, remount per chapter, pull handling, title card and end page wiring |
| `src/features/read/top-bar.tsx`, `src/components/button.tsx`, `src/features/bible/reading-store.ts`, `README.md` | Modify | Comments only: drop «&nbsp;Selah&nbsp;» |
| Docs | Modify | See Task 8 |

Every task ends with the same check, written once here:

```bash
npx tsc --noEmit && npx expo lint
```

Expected: no errors. The app also runs in the Simulator through the Metro server that's already running.

---

### Task 1: One chapter per feed

**Files:**
- Create: `src/features/read/chapter-feed.ts`
- Delete: `src/features/read/feed-items.ts`
- Modify: `src/features/read/verse-feed.tsx`. For now it builds the feed for the start chapter only, so the app keeps compiling. The full wiring is in Task 5.

**Interfaces:**
- Produces:
  ```ts
  export type VerseItem = { type: "verse"; key: string; chapter: number; verse: number; text: string };
  export type ChapterEndItem = { type: "chapterEnd"; key: string; chapter: number }; // key "GEN.1.end"
  export type FeedItem = VerseItem | ChapterEndItem;
  export type ChapterFeed = { chapter: number; items: FeedItem[]; indexByVerse: Map<number, number> };
  export function buildChapterFeed(book: Book, chapter: number): ChapterFeed;
  /** chapter ± 1 if it exists in the book, else null. */
  export function neighborChapter(book: Book, chapter: number, direction: 1 | -1): number | null;
  /** Where to open from a resume key like "GEN.3.5". Unknown or missing key → { chapter: 1, index: 0 }.
   *  An empty verse resolves to the next verse with text. */
  export function startPosition(book: Book, resume: string | null): { chapter: number; index: number };
  /** Index of the chapter's last verse (the item before the end page). */
  export function lastVerseIndex(feed: ChapterFeed): number;
  ```

- **Behavior to keep from `buildFeed`:**
  - Skip verses whose source text is empty, but keep the numbering. In a chapter `["d","","f"]` the keys are `GEN.2.1`, `GEN.2.3`, `GEN.2.end`.
  - Every chapter ends with its end item, including the book's last chapter.
  - Use `parseRefKey` from `@/features/bible/book` in `startPosition`.

- [ ] **Step 1:** Write `chapter-feed.ts`, delete `feed-items.ts`, and point `verse-feed.tsx` at `buildChapterFeed(book, startPosition(book, resume).chapter)`.
- [ ] **Step 2:** Run the check. Expected: clean. In the Simulator, the app opens on the resume verse inside its chapter.
- [ ] **Step 3: Commit** with `feat(read): one chapter per feed`.

---

### Task 2: Transition rules and motion tokens

**Files:**
- Modify: `src/theme/motion.ts`
- Create: `src/features/read/chapter-transition.ts`

**Interfaces:**
- Produces, in `motion.ts`:
  ```ts
  export const chapterMotion = {
    forward: { out: 260, cardIn: 380, hold: 900, cardOut: 320, in: 0 }, // in 0: the verse reveal (§8.2) brings v1 in
    back:    { out: 200, cardIn: 260, hold: 380, cardOut: 220, in: 240 },
    end:     { ring: 900, pause: 200, stagger: 140, olivaReduced: 200 }, // the sprite's own length comes from its atlas
    drift:   { card: 12 },
    pull:    { continue: 110, back: 90 },
  } as const;
  ```
- Produces, in `chapter-transition.ts`:
  ```ts
  export type Direction = "forward" | "back";
  export type Timeline = { out: number; cardIn: number; hold: number; cardOut: number; in: number; swapAt: number; total: number };
  /** swapAt = out + cardIn + hold; total = swapAt + cardOut + in. Reduce Motion halves every phase except hold. */
  export function transitionTimeline(direction: Direction, reduceMotion: boolean): Timeline;
  export type ReleaseInput = { offsetY: number; maxOffsetY: number; hasPrev: boolean; hasNext: boolean; busy: boolean };
  /** "back" if offsetY ≤ −pull.back and hasPrev; "forward" if offsetY − maxOffsetY ≥ pull.continue and hasNext; else null. Always null when busy. */
  export function releaseIntent(input: ReleaseInput): Direction | null;
  ```

- **Values to check by reading the code:**
  - Forward timeline: `swapAt` is 1540 and `total` is 1860.
  - Back timeline: `swapAt` is 840 and `total` is 1300.
  - Forward with Reduce Motion: out 130, cardIn 190, hold 900, cardOut 160.

- [ ] **Step 1:** Add the tokens and both functions.
- [ ] **Step 2:** Run the check. Expected: clean.
- [ ] **Step 3: Commit** with `feat(read): chapter transition rules and motion tokens`.

---

### Task 3: `SpriteSheet` player

**Files:**
- Create: `src/features/oliva/sprite-sheet.tsx`

**Interfaces:**
- Produces:
  ```ts
  /** The subset of the atlas JSON (TexturePacker-style hash) the player reads. */
  export type SpriteAtlas = {
    frames: Record<string, { frame: { x: number; y: number; w: number; h: number }; duration: number }>;
    meta: { size: { w: number; h: number } };
  };
  export function SpriteSheet(props: {
    image: number;          // require("…/oliva-celebration-512.png")
    atlas: SpriteAtlas;     // require("…/oliva-celebration-512.json")
    size: number;           // display size in pt (square frames)
    play: boolean;          // true: play once from frame 0; false: show the last frame
    onStart?: () => void;   // called once when playback starts (the end page fires its haptic here)
    accessibilityLabel?: string;
  }): JSX.Element;
  /** Total length in ms (sum of frame durations), so callers can schedule what follows. */
  export function spriteDuration(atlas: SpriteAtlas): number;
  ```

- **What it reads from the atlas** (computed once with `useMemo`):
  - the frames, in the order they appear in the JSON keys;
  - the frame width from the first frame;
  - `columns = meta.size.w / frameWidth` and `rows = meta.size.h / frameHeight`;
  - `spriteDuration` as the sum of the durations.
  - The delivered frames last 41 or 42 ms, which is even enough to play at a constant rate over the total. Don't time each frame separately.
- **Rendering:**
  - An outer `View`, `size × size`, with `overflow: "hidden"`.
  - Inside it, an `Animated.View` holding an `expo-image` `Image` sized `size × columns` by `size × rows`, with `contentFit="fill"` and `transition={null}`.
- **Playback:**
  - A shared value `frame` animates with `withTiming(frameCount, { duration: spriteDuration(atlas), easing: Easing.linear })`.
  - In `useAnimatedStyle`: `f = Math.min(frameCount − 1, Math.floor(frame.get()))`, then `translateX = −(f % columns) × size` and `translateY = −floor(f / columns) × size`. All of this runs on the UI thread.
  - When `play` turns true, `frame` is set to 0 and the timing starts, and `onStart` is called on the JS side.
  - When `play` is false, `frame` is set to `frameCount − 1` with no animation. It does the same under Reduce Motion.
  - Whatever happens to the outer opacity is up to the caller.

- [ ] **Step 1:** Write the component.
- [ ] **Step 2:** Run the check. Expected: clean.
- [ ] **Step 3: Commit** with `feat(oliva): sprite sheet player`.

---

### Task 4: Chapter-end slide (rename and redesign)

**Files:**
- Rename: `git mv src/features/read/selah-slide.tsx src/features/read/chapter-end-slide.tsx`
- Modify: `src/features/read/chapter-end-slide.tsx`

**Interfaces:**
- Consumes: `SpriteSheet` and `spriteDuration` (Task 3), and `chapterMotion.end` (Task 2).
- Produces:
  ```ts
  export type ChapterEndSlideProps = {
    bookName: string; chapter: number; height: number; readingTop: number; readingBottom: number;
    active: boolean;
    /** Already played once this session: show the final state, no animation, no haptic. */
    played: boolean;
    onPlayed: () => void;
    /** null on the book's last chapter: no teaser, no button. */
    next: { label: string /* "Genèse 2" */; teaser: string } | null;
    onContinue: () => void;
  };
  export function ChapterEndSlide(props: ChapterEndSlideProps): JSX.Element;
  ```
- Import these at module level:
  - `CELEBRATION_IMAGE = require("@/assets/images/oliva/celebration/oliva-celebration-512.png")`
  - `CELEBRATION_ATLAS = require("@/assets/images/oliva/celebration/oliva-celebration-512.json") as SpriteAtlas`

- **Layout,** top to bottom, keeping today's scroll fallback:
  1. The ring, `ENDING_RING_SIZE = 136`, stroke 3, using `react-native-svg`:
     - A track `Circle` in `thread.track`, and a fill `Circle` in `accent.primary` with r = 66.5, `strokeLinecap="round"`, rotated −90°.
     - The fill draws through `strokeDashoffset` (from 2πr to 0) over `end.ring`, driven by `useAnimatedProps` on `Animated.createAnimatedComponent(Circle)`.
     - Under Reduce Motion, it fades in already full instead.
  2. `SpriteSheet`, `size={120}`, absolutely centered in the ring.
  3. The eyebrow «&nbsp;Chapitre terminé&nbsp;» (`labelEyebrow`, `accent.primary`).
  4. The title `{bookName} {chapter}` (`displayL`, `accessibilityRole="header"`).
  5. A `GlassSurface` card with the two lines (`scriptureCard`; the first line in `uiCallout`, `text.secondary`).
  6. If `next` is set: the teaser (`uiCallout`, `text.tertiary`, `numberOfLines={1}`) and one primary `Button`.

- **Choreography when `active && !played`:**
  1. Everything except the ring starts hidden.
  2. The ring runs over `end.ring`.
  3. Then the sprite starts (`play` true) and Oliva's container goes to opacity 1. `onStart` fires the success haptic and `onPlayed()`. The title group fades in over 320 ms at the same time.
  4. After `spriteDuration(atlas) + end.pause`, the card, the teaser and the button fade in, each `end.stagger` after the one before, rising 8 pt.
  - **Under Reduce Motion:** Oliva fades in on the last frame over `end.olivaReduced`, the rest uses opacity only, and the rest of the page starts after `end.olivaReduced + end.pause`.

- **When `played`:** everything shows at once, and the sprite is on its last frame.
- **Removed:** the partial ring, `versesRead`/`verseCount`/`finished`, the `SymbolView` check, the secondary button, `onDone`, and the word «&nbsp;Selah&nbsp;».

- [ ] **Step 1:** Run `npx expo install react-native-svg`.
- [ ] **Step 2:** Make the rename and the redesign.
- [ ] **Step 3:** Run the check. Expected: it fails only in `verse-feed.tsx`, which still uses `SelahSlide`. Task 5 fixes that, and the two tasks are committed together.

---

### Task 5: Title card, transition hook, feed wiring

**Files:**
- Create: `src/features/read/chapter-title-card.tsx`
- Create: `src/features/read/use-chapter-transition.ts`
- Modify: `src/features/read/verse-feed.tsx`

**Interfaces:**
- Consumes:
  - Task 1: `buildChapterFeed`, `neighborChapter`, `startPosition`, `lastVerseIndex`.
  - Task 2: `transitionTimeline`, `releaseIntent`, `Direction`.
  - Task 4: `ChapterEndSlide`.
- Produces:
  ```ts
  // use-chapter-transition.ts
  export function useChapterTransition(): {
    busy: boolean;
    stageStyle: AnimatedStyle;  // feed + chrome opacity 1 → 0 → 1
    card: { progress: SharedValue<number>; direction: SharedValue<number> }; // direction 1 forward, -1 back
    /** Runs the timeline and calls swap() at swapAt, while everything is hidden. Ignored while busy. */
    run(direction: Direction, swap: () => void): void;
  };
  // chapter-title-card.tsx
  export function ChapterTitleCard(props: { eyebrow: string; title: string; progress: SharedValue<number>; direction: SharedValue<number> }): JSX.Element;
  ```

- **The hook:**
  - `run` sets `busy` and builds the timeline with `transitionTimeline(direction, reduceMotion)`.
  - The stage fades from 1 to 0 over `out`.
  - The card's `progress` goes from 0 to 1 over `cardIn`, delayed by `out`. It then goes from 1 to 2 over `cardOut`, delayed by `swapAt`.
  - `swap` is called from a JS `setTimeout(swapAt)`, because it re-renders React.
  - After the swap, the stage fades from 0 to 1 over `in`. When `in` is 0, it jumps straight to 1 and the verse reveal does the fade.
  - At `total`, `busy` is cleared.
  - On unmount, it clears the timers and cancels the animations.

- **The card:**

  | `progress` | Opacity | `translateY` |
  |---|---|---|
  | 0 | 0 | `12 × direction` |
  | 1 | 1 | 0 |
  | 2 | 0 | `−6 × direction` |

  - The drift is 0 under Reduce Motion.
  - It's centered at `VERSE_ANCHOR`, with `pointerEvents="none"`.
  - The eyebrow uses `labelEyebrow` with `text.secondary`, and the title uses `displayL`.

- **The feed:**
  - **State:**
    - `{ chapter, startIndex }` comes from `startPosition(book, readingStore.get().resume)`.
    - `feed = useMemo(() => buildChapterFeed(book, chapter), [book, chapter])`.
  - **List and stage:**
    - The `FlatList` gets `key={chapter}` and `initialScrollIndex={startIndex}`.
    - The `FlatList` and all chrome sit in one `Animated.View` with `stageStyle` and `pointerEvents={busy ? "none" : "auto"}`.
    - `ChapterTitleCard` sits above the stage. Its text is stored in state when `run` starts.
  - **Going forward** (Continue, or `onScrollEndDrag` on the end page when `releaseIntent` gives `"forward"`):
    - The card reads «&nbsp;On continue avec&nbsp;» / `{name} {chapter+1}`.
    - `swap` sets `{ chapter: chapter+1, startIndex: 0 }` and `setIndex(0)`. The verse reveal plays on v1.
  - **Going back** (`onScrollEndDrag` with `index === 0`, when `releaseIntent` gives `"back"`):
    - The card reads «&nbsp;Retour à&nbsp;» / `{name} {chapter−1}`.
    - `swap` sets the previous chapter with `startIndex = lastVerseIndex(previous feed)` and calls `setIndex` with it.
    - That verse's key is added to `revealed`, so the verse comes in with the stage fade instead of being revealed again.
  - **Reading a pull:** `releaseIntent` gets `offsetY = e.nativeEvent.contentOffset.y` and `maxOffsetY = (feed.items.length − 1) × height`.
  - **Settle effect:**
    - Remove the hop back over the Selah.
    - The end-page branch does nothing, because the slide owns its haptic.
    - Keep a `played` `Set<number>` of chapters for `ChapterEndSlide.played`.
  - **Also:**
    - `onScrubEnd` uses `feed.indexByVerse`.
    - Remove `onDone` and `router.navigate("/today")`.

- [ ] **Step 1:** Write the title card and the hook.
- [ ] **Step 2:** Rewire `verse-feed.tsx`.
- [ ] **Step 3:** Run the check. Expected: clean.
- [ ] **Step 4: Commit** Tasks 4 and 5 with `feat(read): chapter end page with Oliva, and fade transitions between chapters`.

---

### Task 6: Remove «&nbsp;Selah&nbsp;» from code comments

**Files:**
- Modify: `src/features/read/top-bar.tsx:11`
- Modify: `src/components/button.tsx:13` (the secondary variant comment becomes "glass, a calm alternative action")
- Modify: `src/features/bible/reading-store.ts:98`
- Modify: `README.md:33`

- [ ] **Step 1:** Make the edits.
- [ ] **Step 2:** Run `grep -rni selah src README.md`. Expected: no output.
- [ ] **Step 3: Commit** with `chore: drop Selah naming from code`.

---

### Task 7: Verify in the iOS Simulator

This is the only behavioral check. Run it on a dev build, and do the feel checks again on a release build when one exists.

- [ ] **End of Genesis 1.**
  - Swipe up from 1:31: the ring draws, then Oliva celebrates once (about 1 s) with the haptic, and the title fades in during it.
  - Then the card, the teaser and the button appear.
  - Oliva rests on the last frame, and there's no flash before frame 0.
- [ ] **A light pull or a flick past the end page** bounces back. A firm pull shows «&nbsp;On continue avec / Genèse 2&nbsp;» for about 0.9 s. Then 2:1 is revealed, the chapter pill reads «&nbsp;Genèse 2&nbsp;», and the position reads «&nbsp;1 / 25&nbsp;».
- [ ] **Tapping Continue twice quickly** plays one transition.
- [ ] **Going back.** Pull down on 2:1: «&nbsp;Retour à / Genèse 1&nbsp;» drifts down, and the feed lands on 1:31 («&nbsp;31 / 31&nbsp;»). The end page never flashes.
- [ ] **Arriving at the end page again.** From 1:31 go to the end page, back, and to the end page again. The final state shows at once, Oliva is still, and there's no second haptic.
- [ ] **Genesis 1:1.** Pulling down only bounces.
- [ ] **Genesis 50.** Scrub, or set the resume key to `GEN.50.1`. Its end page has no teaser and no button, and pulling up only bounces.
- [ ] **Relaunch.** Kill the app and open it again: it reopens on the last settled verse, in the right chapter.
- [ ] **Reduce Motion.** Transitions are fades only, with the same hold, and Oliva fades in on its last frame without playing.
- [ ] **Dark mode and the largest text size.** The end page scrolls and everything is readable. Oliva's transparent edges look clean on `bg.app` in both modes.
- [ ] **Memory.** In the Xcode memory gauge, or by watching for jank, the end page adds about 25 MB at most, and memory drops back after leaving the chapter.

---

### Task 8: Docs

**Files:**
- **`docs/product/features.md`:**
  - TOC line 25.
  - Metrics, lines 53–54.
  - IA tree, line 67.
  - F3 gesture rows, lines 172–173.
  - Feed composition, progress rules and implementation status, lines 176–193.
  - F6: rewrite it as «&nbsp;F6 Chapter end&nbsp;», with the analytics events `chapter_end_viewed{ref}`, `chapter_end_continue` and `chapter_end_backgrounded`, and add a dated note «&nbsp;formerly Selah, renamed 2026-11-30&nbsp;».
  - The mentions at lines 105, 379, 465, 487, 492 and 522.
- **`docs/brand/design-system.md`:**
  - §7.8 becomes `ChapterEndScreen`: the new layout, the 136 pt ring, and Oliva's 120 pt celebration sprite.
  - §7.9: the secondary row.
  - §8.1: the `ease.ring` use.
  - §8.2:
    - Replace the Selah line with the end-page choreography.
    - Add «&nbsp;Chapter transitions&nbsp;», with both timelines and the pull thresholds.
  - §8.3: add `oliva.celebrate` as a sprite sheet (24 frames, 1 s, plays once, holds the last frame), and how sprites are delivered (a sheet plus its atlas JSON, 512 px frames bundled, 768 kept as source).
  - §9, line 402.
  - §10: «&nbsp;Selah chime&nbsp;» becomes «&nbsp;Chapter-end chime&nbsp;».
  - Lines 443 and 449.
  - §13.1, line 519: add `src/features/oliva/`.
  - Do/Don't, line 532: "one way forward, never automatic; stopping is closing the app, with no guilt copy".
- **`docs/brand/foundations.md`:**
  - «&nbsp;Selah day&nbsp;» becomes «&nbsp;reading day&nbsp;» (lines 56–57).
  - Lines 80, 94, 105–106, 141, 152 and 155.
  - Remove the vocabulary row and the explainer at line 164.
  - Line 208.
- **`docs/README.md`:** glossary rows 39 and 44. Refresh the map rows for this plan and the mockup.
- **`docs/research/scroll-the-bible-teardown.md:80`.** Leave `docs/research/redesign-report/index.html` as it is: it's a dated historical report.
- **Front matter:** set `updated:` to 2026-11-30 in every doc you edit.

- [ ] **Step 1:** Make the edits.
- [ ] **Step 2:** Run `grep -rni selah docs --include=*.md`. Expected: only the dated note in F6.
- [ ] **Step 3: Commit** with `docs: chapter end replaces Selah; Oliva celebration sprite; chapter transitions`.

---

## Open points for the user while reviewing

- **What "always finished" means.**
  - The page shows «&nbsp;Chapitre terminé&nbsp;» even if the reader skimmed past verses.
  - The F3 data rule doesn't change: a chapter counts as finished only when every verse has been read, and that's what Today and the north-star metric use.
  - If reaching the end page should also mark the chapter finished, that's a one-line change in Task 5.
- **No stop button.** Removing «&nbsp;J’ai fini pour aujourd’hui&nbsp;» goes against the written rule "stop and continue get equal weight". Task 8 rewrites that rule.
