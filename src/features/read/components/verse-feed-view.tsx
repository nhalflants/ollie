import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { PILL_HEIGHT } from "@/components/pill";
import { useCelebrationSheet } from "@/components/oliva/celebration";
import { bookStore, chapterKey, getBook, isChapterFinished, useBookStore, type Book, type BookCode } from "@/domains/books";
import { planStore } from "@/domains/plans";
import { READ_DWELL_MS, spacing, useColors } from "@/theme";
import { OLIVA_SIZE, TAB_BAR_CLEARANCE, TOP_BAR_OFFSET } from "../constants";
import { useChapterTransition } from "../hooks/use-chapter-transition";
import { chromeStore, useChromeVisible } from "../stores/chrome-store";
import { buildChapterFeed, lastVerseIndex, neighborChapter, startPosition, type FeedItem } from "../utils/chapter-feed";
import { releaseIntent, type Direction } from "../utils/chapter-transition";
import { ActionRail } from "./action-rail";
import { ChapterEndSlide } from "./chapter-end-slide";
import { ChapterTitleCard } from "./chapter-title-card";
import { ChromeFade } from "./chrome-fade";
import { ProgressThread } from "./progress-thread";
import { TopBar } from "./top-bar";
import { VerseSlide } from "./verse-slide";

/** Every verse with text in the chapter has been read: the chapter counts for plans (F16). */
function chapterFinished(book: Book, chapter: number) {
  return isChapterFinished(bookStore.get().read[chapterKey(book.code, chapter)], book.chapters[chapter - 1]);
}

/**
 * Read — the verse feed (features F3). A full-screen vertical pager, one verse per screen,
 * with the chrome (top bar, progress thread, action rail) on top.
 *
 * The feed holds one chapter at a time: its verses, then its end page. Moving to another chapter
 * fades the feed out behind a title card and swaps the chapter while it is hidden: Continue or a
 * firm pull past the end page goes forward, a firm pull down on verse 1 goes back.
 *
 * Within a chapter, one position drives everything: `index`, the slide the pager came to rest on.
 * It sets the top bar, rail and reveal, and starts the haptic, resume point and read timer.
 */
export function VerseFeedView({ bookCode }: { bookCode: BookCode }) {
  const book = getBook(bookCode);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<FeedItem>>(null);
  const transition = useChapterTransition();
  const celebrationSheet = useCelebrationSheet(OLIVA_SIZE);

  // The chapter on screen and the slide its list opens on (changes only with a chapter swap).
  const [position, setPosition] = useState(() => startPosition(book, bookStore.get().resume));
  const feed = useMemo(() => buildChapterFeed(book, position.chapter), [book, position.chapter]);
  const chapter = position.chapter;

  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(position.index);
  const previousIndex = useRef<number | null>(null);
  // Verses revealed once are shown without animation afterwards (§8.2). Created once, never replaced.
  const [revealed] = useState(() => new Set<string>());
  // Chapters whose end page has played this session: a second arrival shows its final state.
  const [played] = useState(() => new Set<number>());
  const [card, setCard] = useState({ eyebrow: "", title: "" });

  const chromeVisible = useChromeVisible();
  const amens = useBookStore((s) => s.amens);
  const verseHaptics = useBookStore((s) => s.settings.verseHaptics);

  const current = feed.items[index] ?? feed.items[0];
  const chapterVerses = book.chapters[chapter - 1];
  const currentVerse = current.type === "verse" ? current.verse : chapterVerses.length;
  const onEnd = current.type === "chapterEnd";
  const previousChapter = neighborChapter(book, chapter, -1);
  const nextChapter = neighborChapter(book, chapter, 1);

  // The verse and the end page stay between the top bar and the tab bar.
  const readingTop = insets.top + TOP_BAR_OFFSET + PILL_HEIGHT + spacing.lg;
  const readingBottom = insets.bottom + TAB_BAR_CLEARANCE;

  // ── Settle: haptic, resume point, read timer ─────────────────────────────────────────
  useEffect(() => {
    const item = feed.items[index];
    const previous = previousIndex.current;
    previousIndex.current = index;
    if (!item) return;
    // The end page owns its own arrival (ring, Oliva, success haptic). A finished chapter counts for plans (F16).
    if (item.type === "chapterEnd") {
      if (chapterFinished(book, item.chapter)) planStore.recordChapterFinished(chapterKey(bookCode, item.chapter));
      return;
    }

    // No selection haptic on a chapter swap: it happens hidden behind the title card.
    const moved = previous !== null && previous !== index && !transition.busy;
    if (moved && verseHaptics) Haptics.selectionAsync();
    bookStore.setResume(item.key);

    // A verse counts as read once its slide has stayed settled for 1.5 s.
    const timer = setTimeout(() => {
      const key = chapterKey(bookCode, item.chapter);
      const wasFinished = chapterFinished(book, item.chapter);
      bookStore.markVerseRead(key, item.verse);
      // The last unread verse finishes the chapter for plans, even if the end page is never reached.
      if (!wasFinished && chapterFinished(book, item.chapter)) planStore.recordChapterFinished(key);
    }, READ_DWELL_MS);
    return () => clearTimeout(timer);
    // transition.busy is read, not a reason to re-settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, feed, bookCode, verseHaptics]);

  // ── Actions ──────────────────────────────────────────────────────────────────────────
  const jumpTo = (target: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index: target, animated });
    // A jump without animation has no momentum event: settle right away.
    if (!animated) setIndex(target);
  };

  const toggleAmen = (key: string) => {
    bookStore.toggleAmen(key);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  const onScrubEnd = (verse: number) => {
    // Land on the scrubbed verse, or the next one with text if the source skips it.
    for (let v = verse; v <= chapterVerses.length; v++) {
      const target = feed.indexByVerse.get(v);
      if (target !== undefined) return jumpTo(target, false);
    }
  };

  /** Fade to the title card, swap the chapter while hidden, fade back in. */
  const changeChapter = (to: Direction) => {
    const target = to === "forward" ? nextChapter : previousChapter;
    if (target === null || transition.busy) return;
    const eyebrow = to === "forward" ? "On continue avec" : "Retour à";
    setCard({ eyebrow, title: `${book.name} ${target}` });
    AccessibilityInfo.announceForAccessibility(`${eyebrow} ${book.name} ${target}`);
    transition.run(to, () => {
      const nextFeed = buildChapterFeed(book, target);
      // Forward opens on verse 1 (it reveals); back lands on the last verse, shown as already read.
      const startIndex = to === "forward" ? 0 : lastVerseIndex(nextFeed);
      if (to === "back") revealed.add(nextFeed.items[startIndex].key);
      previousIndex.current = null;
      setPosition({ chapter: target, index: startIndex });
      setIndex(startIndex);
    });
  };

  // A firm pull at either end of the chapter changes chapter; a light pull or a flick only bounces.
  const onScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const intent = releaseIntent({
      offsetY: e.nativeEvent.contentOffset.y,
      maxOffsetY: (feed.items.length - 1) * height,
      hasPrev: index === 0 && previousChapter !== null,
      hasNext: onEnd && nextChapter !== null,
      busy: transition.busy,
    });
    if (intent) changeChapter(intent);
  };

  // ── Render ───────────────────────────────────────────────────────────────────────────
  const renderItem = ({ item, index: itemIndex }: { item: FeedItem; index: number }) => {
    const active = itemIndex === index && !transition.holding;
    if (item.type === "chapterEnd") {
      const teaser = book.chapters[item.chapter]?.find((t) => t !== "");
      return (
        <ChapterEndSlide
          bookName={book.name}
          chapter={item.chapter}
          height={height}
          readingTop={readingTop}
          readingBottom={readingBottom}
          active={active}
          played={played.has(item.chapter)}
          onPlayed={() => played.add(item.chapter)}
          next={nextChapter !== null && teaser ? { label: `${book.name} ${nextChapter}`, teaser } : null}
          onContinue={() => changeChapter("forward")}
          sheet={celebrationSheet}
        />
      );
    }
    return (
      <VerseSlide
        item={item}
        bookName={book.name}
        height={height}
        readingTop={readingTop}
        readingBottom={readingBottom}
        active={active}
        revealed={revealed.has(item.key)}
        amened={amens[item.key] === true}
        onRevealed={(key) => revealed.add(key)}
        onAmen={toggleAmen}
        onToggleChrome={chromeStore.toggle}
      />
    );
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.bg.app }}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      {/* Stage: the feed and its chrome, faded out during a chapter change. */}
      <Animated.View
        style={[{ flex: 1 }, transition.stageStyle]}
        pointerEvents={transition.busy ? "none" : "auto"}
      >
        {height > 0 ? (
          <FlatList
            key={chapter}
            ref={listRef}
            data={feed.items}
            keyExtractor={(item) => item.key}
            renderItem={renderItem}
            extraData={{ index, amens, height, colors, holding: transition.holding }}
            getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
            initialScrollIndex={position.index}
            pagingEnabled
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            scrollsToTop={false}
            initialNumToRender={1}
            maxToRenderPerBatch={3}
            windowSize={5}
            onScrollEndDrag={onScrollEndDrag}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.y / height))}
            onScrollToIndexFailed={({ index: target }) =>
              listRef.current?.scrollToOffset({ offset: target * height, animated: false })
            }
          />
        ) : null}

        {/* Chrome: top bar (stays visible on the end page) */}
        <ChromeFade
          visible={chromeVisible || onEnd}
          edge="top"
          style={{ position: "absolute", top: insets.top + TOP_BAR_OFFSET, left: 0, right: 0 }}
        >
          <TopBar
            bookName={book.name}
            chapter={chapter}
            position={onEnd ? null : `${currentVerse} / ${chapterVerses.length}`}
            onPreviousChapter={previousChapter !== null ? () => changeChapter("back") : undefined}
          />
        </ChromeFade>

        {!onEnd ? (
          <>
            {/* Chrome: progress thread along the left edge */}
            <ChromeFade
              visible={chromeVisible}
              edge="left"
              style={{ position: "absolute", left: 0, top: readingTop - spacing.sm, bottom: readingBottom }}
            >
              <ProgressThread verses={chapterVerses} verse={currentVerse} onScrubEnd={onScrubEnd} />
            </ChromeFade>

            {/* Chrome: action rail on the right edge */}
            <ChromeFade
              visible={chromeVisible}
              edge="right"
              style={{ position: "absolute", right: spacing.xs, bottom: readingBottom }}
            >
              <ActionRail amened={amens[current.key] === true} onAmen={() => toggleAmen(current.key)} />
            </ChromeFade>
          </>
        ) : null}
      </Animated.View>

      {height > 0 ? (
        <ChapterTitleCard
          eyebrow={card.eyebrow}
          title={card.title}
          progress={transition.card.progress}
          direction={transition.card.direction}
          height={height}
          shown={transition.busy}
        />
      ) : null}
    </View>
  );
}
