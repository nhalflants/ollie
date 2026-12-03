import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { PILL_HEIGHT } from "@/components/pill";
import { bookStore, getChapter, useBookStore, type Chapter, type ChapterRef, type VersionId } from "@/domains/books";
import { READ_DWELL_MS, spacing, useColors } from "@/theme";
import { TOP_BAR_OFFSET } from "../constants";
import { useChapterTransition } from "../hooks/use-chapter-transition";
import { chromeStore, useChromeVisible } from "../stores/chrome-store";
import { buildChapterFeed, lastVerseIndex, releaseIntent, startPosition, type Direction, type FeedItem } from "../utils";
import { ActionRail } from "./action-rail";
import { ChapterTitleCard } from "./chapter-title-card";
import { ChromeFade } from "./chrome-fade";
import { ProgressThread } from "./progress-thread";
import { TopBar } from "./top-bar";
import { VerseSlide } from "./verse-slide";

/** What the end slide gets from the feed: whether it is the settled slide, and the reading area. */
export type EndSlideProps = { active: boolean; height: number; readingTop: number; readingBottom: number };

/**
 * One way into the feed (spec: docs/superpowers/specs/2026-12-01-plan-reading-design.md). The feed knows nothing
 * about where it was opened from: Lire (useBibleSession) and a plan day (usePlanDaySession) each build a session.
 */
export type ReadingSession = {
  /** In reading order. Lire: every bundled chapter. A plan: day d's chapters. */
  chapters: ChapterRef[];
  /** Where the feed opens: `chapter` is an index into `chapters`, `verse` a verse id ("17a"), null for the first verse. */
  start: { chapter: number; verse: string | null };
  /** A verse slide has settled: the resume point. */
  onSettle(verseKey: string): void;
  /** A verse stayed settled READ_DWELL_MS. */
  onVerseRead(ref: ChapterRef, id: string): void;
  /** Slide shown after the last verse of the last chapter. Omitted in Lire. */
  end?: (p: EndSlideProps) => ReactNode;
};

type VerseFeedProps = {
  session: ReadingSession;
  /** Space kept free under the reading area, above the bottom safe area (tab bar in Lire). */
  bottomClearance: number;
  /** Plan reading: a close button in the top bar. */
  onClose?: () => void;
  /** Lire: the book pill opens the book picker (F7). */
  onChooseBook?: () => void;
};

/** The chapter at `index` in the session, in the version being read. */
function sessionChapter(chapters: ChapterRef[], index: number, version: VersionId): Chapter {
  const ref = chapters[index];
  const chapter = getChapter(version, ref);
  if (!chapter) throw new Error(`Unknown chapter ${ref}`);
  return chapter;
}

/**
 * The verse feed (features F3): a full-screen vertical pager, one verse per screen, with the chrome
 * (top bar, progress thread, action rail) on top.
 *
 * The feed holds one chapter of the session at a time: its verses, plus the session's end slide on its last
 * chapter. Moving to another chapter fades the feed out behind a title card and swaps the chapter while it is
 * hidden: a firm pull past the last verse goes forward, a firm pull down on verse 1 goes back.
 *
 * Within a chapter, one position drives everything: `index`, the slide the pager came to rest on.
 * It sets the top bar, rail and reveal, and starts the session's resume point and read timer.
 */
export function VerseFeed({ session, bottomClearance, onClose, onChooseBook }: VerseFeedProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<FeedItem>>(null);
  const transition = useChapterTransition();
  // The session's callbacks may be new functions on every render: the settle effect calls the latest ones.
  const settle = useEffectEvent((key: string) => session.onSettle(key));
  const markRead = useEffectEvent((ref: ChapterRef, id: string) => session.onVerseRead(ref, id));
  const version = useBookStore((s) => s.version);

  const { chapters } = session;
  const hasEnd = session.end !== undefined;
  const feedFor = (index: number) =>
    buildChapterFeed(sessionChapter(chapters, index, version), hasEnd && index === chapters.length - 1);

  // The chapter on screen (an index into the session) and the slide its list opens on (changes only with a chapter swap).
  const [position, setPosition] = useState(() => {
    const chapter = Math.min(Math.max(0, session.start.chapter), chapters.length - 1);
    return { chapter, index: startPosition(feedFor(chapter), session.start.verse) };
  });
  const current = sessionChapter(chapters, position.chapter, version);
  const { ref, chapter, bookName } = current;
  const feed = useMemo(
    () => buildChapterFeed(current, hasEnd && position.chapter === chapters.length - 1),
    [current, hasEnd, position.chapter, chapters.length],
  );
  // The progress thread works by position: texts for its preview, labels for its bubble.
  const verseTexts = useMemo(() => current.verses.map((v) => v.text), [current]);
  const verseLabels = useMemo(() => current.verses.map((v) => v.label), [current]);

  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(position.index);
  // Verses revealed once are shown without animation afterwards (§8.2). Created once, never replaced.
  const [revealed] = useState(() => new Set<string>());
  const [card, setCard] = useState({ eyebrow: "", title: "" });

  const chromeVisible = useChromeVisible();
  const likes = useBookStore((s) => s.likes);

  const item = feed.items[index] ?? feed.items[0];
  const currentVerse = item.type === "verse" ? item.position : verseTexts.length;
  const onEnd = item.type === "end";
  const hasPrevious = position.chapter > 0;
  const hasNext = position.chapter < chapters.length - 1;

  // The verse and the end page stay between the top bar and the bottom bar (or the bottom edge).
  const readingTop = insets.top + TOP_BAR_OFFSET + PILL_HEIGHT + spacing.lg;
  const readingBottom = insets.bottom + bottomClearance;

  // ── Settle: resume point, read timer ─────────────────────────────────────────────────
  useEffect(() => {
    const settled = feed.items[index];
    // The end page owns its own arrival.
    if (!settled || settled.type !== "verse") return;

    settle(settled.key);

    // A verse counts as read once its slide has stayed settled for 1.5 s.
    const timer = setTimeout(() => markRead(ref, settled.id), READ_DWELL_MS);
    return () => clearTimeout(timer);
  }, [index, feed, ref]);

  // ── Actions ──────────────────────────────────────────────────────────────────────────
  const jumpTo = (target: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index: target, animated });
    // A jump without animation has no momentum event: settle right away.
    if (!animated) setIndex(target);
  };

  const toggleLike = (key: string) => {
    bookStore.toggleLike(key);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  /** The thread scrubs by position: verse slides come first in the feed, so position p is slide p - 1. */
  const onScrubEnd = (position: number) => jumpTo(position - 1, false);

  /** Fade to the title card, swap the chapter while hidden, fade back in. */
  const changeChapter = (to: Direction) => {
    const targetIndex = position.chapter + (to === "forward" ? 1 : -1);
    if (targetIndex < 0 || targetIndex >= chapters.length || transition.busy) return;
    const target = sessionChapter(chapters, targetIndex, version);
    const eyebrow = to === "forward" ? "On continue avec" : "Retour à";
    const title = `${target.bookName} ${target.chapter}`;
    setCard({ eyebrow, title });
    AccessibilityInfo.announceForAccessibility(`${eyebrow} ${title}`);
    transition.run(to, () => {
      const nextFeed = feedFor(targetIndex);
      // Forward opens on verse 1 (it reveals); back lands on the last verse, shown as already read.
      const startIndex = to === "forward" ? 0 : lastVerseIndex(nextFeed);
      if (to === "back") revealed.add(nextFeed.items[startIndex].key);
      setPosition({ chapter: targetIndex, index: startIndex });
      setIndex(startIndex);
    });
  };

  // A firm pull at either end of the chapter changes chapter; a light pull or a flick only bounces.
  const onScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const intent = releaseIntent({
      offsetY: e.nativeEvent.contentOffset.y,
      maxOffsetY: (feed.items.length - 1) * height,
      hasPrev: index === 0 && hasPrevious,
      // The end page is reached with a normal swipe and never pulls forward.
      hasNext: !onEnd && index === feed.items.length - 1 && hasNext,
      busy: transition.busy,
    });
    if (intent) changeChapter(intent);
  };

  // ── Render ───────────────────────────────────────────────────────────────────────────
  const renderItem = ({ item: slide, index: itemIndex }: { item: FeedItem; index: number }) => {
    const active = itemIndex === index && !transition.holding;
    if (slide.type === "end") return <>{session.end?.({ active, height, readingTop, readingBottom })}</>;
    return (
      <VerseSlide
        item={slide}
        bookName={bookName}
        height={height}
        readingTop={readingTop}
        readingBottom={readingBottom}
        active={active}
        revealed={revealed.has(slide.key)}
        liked={likes[slide.key] === true}
        onRevealed={(key) => revealed.add(key)}
        onLike={toggleLike}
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
            key={ref}
            ref={listRef}
            data={feed.items}
            keyExtractor={(slide) => slide.key}
            renderItem={renderItem}
            extraData={{ index, likes, height, colors, holding: transition.holding, end: session.end }}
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
            bookName={bookName}
            chapter={chapter}
            position={onEnd ? null : `${currentVerse} / ${verseTexts.length}`}
            onPreviousChapter={hasPrevious ? () => changeChapter("back") : undefined}
            onClose={onClose}
            onChooseBook={onChooseBook}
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
              <ProgressThread verses={verseTexts} labels={verseLabels} verse={currentVerse} onScrubEnd={onScrubEnd} />
            </ChromeFade>

            {/* Chrome: action rail on the right edge */}
            <ChromeFade
              visible={chromeVisible}
              edge="right"
              style={{ position: "absolute", right: spacing.xs, bottom: readingBottom }}
            >
              <ActionRail liked={likes[item.key] === true} onLike={() => toggleLike(item.key)} />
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
