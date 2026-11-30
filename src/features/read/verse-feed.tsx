import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, View, type ListViewToken } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { SceneBackground } from "@/components/scene-background";
import { chapterKey, getBook, type BookCode } from "@/features/bible/book";
import { countRead, isChapterFinished, readingStore, useReading } from "@/features/bible/reading-store";
import { layout, READ_DWELL_MS, scenes, spacing } from "@/theme";
import { ActionRail } from "./action-rail";
import { ChromeFade } from "./chrome-fade";
import { chromeStore, useChromeVisible } from "./chrome-store";
import { buildFeed, type FeedItem } from "./feed-items";
import { ProgressThread } from "./progress-thread";
import { SelahSlide } from "./selah-slide";
import { TopBar } from "./top-bar";
import { VerseSlide } from "./verse-slide";

const VIEWABILITY = { itemVisiblePercentThreshold: 50 };

/**
 * Read — the verse feed (features F3). A full-screen vertical pager, one verse per screen,
 * with the scene cross-fading behind it and the chrome (top bar, thread, rail) on top.
 *
 * Two positions drive everything:
 * - `activeIndex`: the slide that is ≥ 50% visible → scene, top bar, rail, reveal.
 * - `settledIndex`: the slide the pager came to rest on → haptic, resume point, read timer.
 */
export function VerseFeed({ bookCode }: { bookCode: BookCode }) {
  const book = getBook(bookCode);
  const feed = useMemo(() => buildFeed(book), [book]);
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<FeedItem>>(null);

  const [height, setHeight] = useState(0);
  const [initialIndex] = useState(() => {
    const resume = readingStore.get().resume;
    return (resume && feed.indexByRef.get(resume)) || 0;
  });
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [settledIndex, setSettledIndex] = useState(initialIndex);

  const chromeVisible = useChromeVisible();
  const amens = useReading((s) => s.amens);
  const readMasks = useReading((s) => s.read);
  const verseHaptics = useReading((s) => s.settings.verseHaptics);

  // Long-lived mutable collections (created once, never replaced):
  // verses revealed once are shown without animation afterwards (§8.2),
  // and when the reader first settled in each chapter this session (for the Selah's minutes).
  const [revealed] = useState(() => new Set<string>());
  const [chapterStartedAt] = useState(() => new Map<number, number>());
  const previousSettled = useRef<number | null>(null);
  const [selahMinutes, setSelahMinutes] = useState(1);

  const active = feed.items[activeIndex];
  const activeScene = scenes[active.scene];
  const chapterVerses = book.chapters[active.chapter - 1];
  const activeVerse = active.type === "verse" ? active.verse : chapterVerses.length;

  // ── Settle: haptic, resume point, read timer, Selah rules ────────────────────────────
  useEffect(() => {
    const item = feed.items[settledIndex];
    const previous = previousSettled.current;
    previousSettled.current = settledIndex;
    const moved = previous !== null && previous !== settledIndex;

    if (item.type === "selah") {
      // No Selah going backwards (F3): hop over it to the previous chapter's last verse.
      if (previous !== null && previous > settledIndex) {
        listRef.current?.scrollToIndex({ index: settledIndex - 1, animated: true });
        return;
      }
      const started = chapterStartedAt.get(item.chapter);
      setSelahMinutes(started ? Math.max(1, Math.round((Date.now() - started) / 60000)) : 1);
      if (moved && isChapterFinished(readingStore.get().read[chapterKey(bookCode, item.chapter)], book.chapters[item.chapter - 1])) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      return;
    }

    if (moved && verseHaptics) Haptics.selectionAsync();
    readingStore.setResume(item.key);
    if (!chapterStartedAt.has(item.chapter)) chapterStartedAt.set(item.chapter, Date.now());

    // A verse counts as read once its slide has stayed settled for 1.5 s.
    const timer = setTimeout(
      () => readingStore.markVerseRead(chapterKey(bookCode, item.chapter), item.verse),
      READ_DWELL_MS,
    );
    return () => clearTimeout(timer);
  }, [settledIndex, feed, book, bookCode, verseHaptics, chapterStartedAt]);

  // ── Actions ──────────────────────────────────────────────────────────────────────────
  const jumpTo = (index: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index, animated });
    if (!animated) {
      // A jump has no momentum event: settle right away.
      setActiveIndex(index);
      setSettledIndex(index);
    }
  };

  const toggleAmen = (key: string) => {
    readingStore.toggleAmen(key);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  const onScrubEnd = (verse: number) => {
    // Land on the scrubbed verse, or the next one with text if the source skips it.
    for (let v = verse; v <= chapterVerses.length; v++) {
      const index = feed.indexByRef.get(`${bookCode}.${active.chapter}.${v}`);
      if (index !== undefined) return jumpTo(index, false);
    }
  };

  // FlatList requires this callback to never change identity.
  const [onViewableItemsChanged] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setActiveIndex(first.index);
  });

  // ── Render ───────────────────────────────────────────────────────────────────────────
  const renderItem = ({ item, index }: { item: FeedItem; index: number }) => {
    if (item.type === "selah") {
      const verses = book.chapters[item.chapter - 1];
      const mask = readMasks[chapterKey(bookCode, item.chapter)];
      return (
        <SelahSlide
          bookName={book.name}
          chapter={item.chapter}
          scene={item.scene}
          height={height}
          topInset={insets.top}
          bottomInset={insets.bottom}
          active={index === activeIndex}
          versesRead={countRead(mask)}
          verseCount={verses.filter((t) => t !== "").length}
          finished={isChapterFinished(mask, verses)}
          minutes={selahMinutes}
          nextPreview={book.chapters[item.chapter]?.find((t) => t !== "") ?? ""}
          onContinue={() => jumpTo(index + 1, true)}
          onDone={() => {
            chromeStore.show();
            router.navigate("/today");
          }}
        />
      );
    }
    return (
      <VerseSlide
        item={item}
        bookName={book.name}
        height={height}
        active={index === activeIndex}
        revealed={revealed.has(item.key)}
        amened={amens[item.key] === true}
        onRevealed={(key) => revealed.add(key)}
        onAmen={toggleAmen}
        onToggleChrome={chromeStore.toggle}
      />
    );
  };

  const onSelah = active.type === "selah";
  const showChrome = chromeVisible || onSelah;

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <SceneBackground scene={active.scene} />

      {height > 0 ? (
        <FlatList
          ref={listRef}
          data={feed.items}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          extraData={{ activeIndex, amens, readMasks, selahMinutes, height }}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          initialScrollIndex={initialIndex}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          scrollsToTop={false}
          initialNumToRender={1}
          maxToRenderPerBatch={3}
          windowSize={5}
          viewabilityConfig={VIEWABILITY}
          onViewableItemsChanged={onViewableItemsChanged}
          onMomentumScrollEnd={(e) => setSettledIndex(Math.round(e.nativeEvent.contentOffset.y / height))}
          onScrollToIndexFailed={({ index }) =>
            listRef.current?.scrollToOffset({ offset: index * height, animated: false })
          }
        />
      ) : null}

      {/* Chrome: top bar */}
      <ChromeFade
        visible={showChrome}
        edge="top"
        style={{ position: "absolute", top: insets.top + spacing.sm, left: 0, right: 0 }}
      >
        <TopBar
          bookName={book.name}
          chapter={active.chapter}
          position={onSelah ? null : `${activeVerse} / ${chapterVerses.length}`}
          tone={activeScene.tone}
          textColor={activeScene.text}
        />
      </ChromeFade>

      {!onSelah ? (
        <>
          {/* Chrome: progress thread (left edge) */}
          <ChromeFade
            visible={chromeVisible}
            edge="left"
            style={{
              position: "absolute",
              left: layout.threadX - (layout.threadTouchWidth - layout.threadWidth) / 2,
              top: insets.top + spacing.sm + layout.pillHeight + spacing.md,
              bottom: insets.bottom + layout.tabBarClearance,
            }}
          >
            <ProgressThread
              verses={chapterVerses}
              verse={activeVerse}
              accentColor={activeScene.accent}
              tone={activeScene.tone}
              textColor={activeScene.text}
              onScrubEnd={onScrubEnd}
            />
          </ChromeFade>

          {/* Chrome: action rail (right edge) */}
          <ChromeFade
            visible={chromeVisible}
            edge="right"
            style={{ position: "absolute", right: spacing.xs, bottom: insets.bottom + layout.tabBarClearance }}
          >
            <ActionRail
              amened={amens[active.key] === true}
              textColor={activeScene.text}
              accentColor={activeScene.accent}
              onAmen={() => toggleAmen(active.key)}
            />
          </ChromeFade>
        </>
      ) : null}
    </View>
  );
}
