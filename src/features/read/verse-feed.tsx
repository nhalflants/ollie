import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { PILL_HEIGHT } from "@/components/pill";
import { chapterKey, getBook, type BookCode } from "@/features/bible/book";
import { countRead, isChapterFinished, readingStore, useReading } from "@/features/bible/reading-store";
import { READ_DWELL_MS, spacing, useColors } from "@/theme";
import { ActionRail } from "./action-rail";
import { ChromeFade } from "./chrome-fade";
import { chromeStore, useChromeVisible } from "./chrome-store";
import { buildFeed, type FeedItem } from "./feed-items";
import { TAB_BAR_CLEARANCE, TOP_BAR_OFFSET } from "./feed-layout";
import { ProgressThread } from "./progress-thread";
import { SelahSlide } from "./selah-slide";
import { TopBar } from "./top-bar";
import { VerseSlide } from "./verse-slide";

/**
 * Read — the verse feed (features F3). A full-screen vertical pager, one verse per screen,
 * with the chrome (top bar, progress thread, action rail) on top.
 *
 * One position drives everything: `index`, the slide the pager came to rest on.
 * It sets the top bar, rail and reveal, and starts the haptic, resume point and read timer.
 */
export function VerseFeed({ bookCode }: { bookCode: BookCode }) {
  const book = getBook(bookCode);
  const feed = useMemo(() => buildFeed(book), [book]);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<FeedItem>>(null);

  const [height, setHeight] = useState(0);
  const [initialIndex] = useState(() => {
    const resume = readingStore.get().resume;
    return (resume && feed.indexByRef.get(resume)) || 0;
  });
  const [index, setIndex] = useState(initialIndex);
  const previousIndex = useRef<number | null>(null);
  // Verses revealed once are shown without animation afterwards (§8.2). Created once, never replaced.
  const [revealed] = useState(() => new Set<string>());

  const chromeVisible = useChromeVisible();
  const amens = useReading((s) => s.amens);
  const readMasks = useReading((s) => s.read);
  const verseHaptics = useReading((s) => s.settings.verseHaptics);

  const current = feed.items[index];
  const chapterVerses = book.chapters[current.chapter - 1];
  const currentVerse = current.type === "verse" ? current.verse : chapterVerses.length;

  // The verse and Selah content stay between the top bar and the tab bar.
  const readingTop = insets.top + TOP_BAR_OFFSET + PILL_HEIGHT + spacing.lg;
  const readingBottom = insets.bottom + TAB_BAR_CLEARANCE;

  // ── Settle: haptic, resume point, read timer, Selah rules ────────────────────────────
  useEffect(() => {
    const item = feed.items[index];
    const previous = previousIndex.current;
    previousIndex.current = index;
    const moved = previous !== null && previous !== index;

    if (item.type === "selah") {
      // No Selah going backwards (F3): hop over it to the previous chapter's last verse.
      if (previous !== null && previous > index) {
        listRef.current?.scrollToIndex({ index: index - 1, animated: true });
        return;
      }
      const mask = readingStore.get().read[chapterKey(bookCode, item.chapter)];
      if (moved && isChapterFinished(mask, book.chapters[item.chapter - 1])) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      return;
    }

    if (moved && verseHaptics) Haptics.selectionAsync();
    readingStore.setResume(item.key);

    // A verse counts as read once its slide has stayed settled for 1.5 s.
    const timer = setTimeout(
      () => readingStore.markVerseRead(chapterKey(bookCode, item.chapter), item.verse),
      READ_DWELL_MS,
    );
    return () => clearTimeout(timer);
  }, [index, feed, book, bookCode, verseHaptics]);

  // ── Actions ──────────────────────────────────────────────────────────────────────────
  const jumpTo = (target: number, animated: boolean) => {
    listRef.current?.scrollToIndex({ index: target, animated });
    // A jump without animation has no momentum event: settle right away.
    if (!animated) setIndex(target);
  };

  const toggleAmen = (key: string) => {
    readingStore.toggleAmen(key);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  const onScrubEnd = (verse: number) => {
    // Land on the scrubbed verse, or the next one with text if the source skips it.
    for (let v = verse; v <= chapterVerses.length; v++) {
      const target = feed.indexByRef.get(`${bookCode}.${current.chapter}.${v}`);
      if (target !== undefined) return jumpTo(target, false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────────────
  const renderItem = ({ item, index: itemIndex }: { item: FeedItem; index: number }) => {
    if (item.type === "selah") {
      const verses = book.chapters[item.chapter - 1];
      const mask = readMasks[chapterKey(bookCode, item.chapter)];
      return (
        <SelahSlide
          bookName={book.name}
          chapter={item.chapter}
          height={height}
          readingTop={readingTop}
          readingBottom={readingBottom}
          active={itemIndex === index}
          versesRead={countRead(mask)}
          verseCount={verses.filter((t) => t !== "").length}
          finished={isChapterFinished(mask, verses)}
          nextPreview={book.chapters[item.chapter]?.find((t) => t !== "") ?? ""}
          onContinue={() => jumpTo(itemIndex + 1, true)}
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
        readingTop={readingTop}
        readingBottom={readingBottom}
        active={itemIndex === index}
        revealed={revealed.has(item.key)}
        amened={amens[item.key] === true}
        onRevealed={(key) => revealed.add(key)}
        onAmen={toggleAmen}
        onToggleChrome={chromeStore.toggle}
      />
    );
  };

  const onSelah = current.type === "selah";

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.bg.app }}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      {height > 0 ? (
        <FlatList
          ref={listRef}
          data={feed.items}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          extraData={{ index, amens, readMasks, height, colors }}
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          initialScrollIndex={initialIndex}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          scrollsToTop={false}
          initialNumToRender={1}
          maxToRenderPerBatch={3}
          windowSize={5}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.y / height))}
          onScrollToIndexFailed={({ index: target }) =>
            listRef.current?.scrollToOffset({ offset: target * height, animated: false })
          }
        />
      ) : null}

      {/* Chrome: top bar (stays visible on Selah) */}
      <ChromeFade
        visible={chromeVisible || onSelah}
        edge="top"
        style={{ position: "absolute", top: insets.top + TOP_BAR_OFFSET, left: 0, right: 0 }}
      >
        <TopBar
          bookName={book.name}
          chapter={current.chapter}
          position={onSelah ? null : `${currentVerse} / ${chapterVerses.length}`}
        />
      </ChromeFade>

      {!onSelah ? (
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
    </View>
  );
}
