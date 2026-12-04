import * as Haptics from "expo-haptics";
import { router, Stack } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { ProgressBar } from "@/components/progress-bar";
import { ThemedText } from "@/components/themed-text";
import {
  bookList,
  bookStore,
  chapterRef,
  finishedChapters,
  isBookCode,
  parseVerseKey,
  useBookStore,
  verseIds,
} from "@/domains/books";
import { layout, spacing, useColors } from "@/theme";

import { chapterProgressLabel } from "../utils";
import { ChapterTile } from "./chapter-tile";

const COLUMNS = 5;
const GAP = spacing.sm;

/** Closes the book picker sheet from inside its nested stack, back to Lire. */
const closeSheet = () => router.dismissTo("/");

/**
 * A book's chapter page, /books/[book], pushed inside the book picker sheet (F7, spec 2026-12-04-chapter-picker-design):
 * the book's progress, then a compact grid of chapters. A tap opens Lire on that chapter's first verse (the current
 * chapter only closes the sheet); a long-press marks a chapter read or unread.
 */
export function BookChaptersView({ code }: { code: string }) {
  const colors = useColors();
  const version = useBookStore((s) => s.version);
  const read = useBookStore((s) => s.read);
  const resume = useBookStore((s) => s.resume);
  const [width, setWidth] = useState(0);

  const book = useMemo(
    () => (isBookCode(code) ? bookList(version).find((b) => b.code === code) : undefined),
    [code, version],
  );
  const finished = useMemo(
    () => (book ? finishedChapters(book, read, (ref) => verseIds(version, ref)) : new Set<number>()),
    [book, read, version],
  );

  if (!book) return <Stack.Screen options={{ title: "Livre" }} />;

  // The chapter Lire is on, when its resume verse is in this book.
  const at = resume ? parseVerseKey(resume) : null;
  const current = at?.book === book.code ? at.chapter : null;
  const total = book.chapters.length;
  const progress = chapterProgressLabel(finished.size, total);
  const tileSize = width > 0 ? Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS) : 0;

  const open = (chapter: number) => {
    if (chapter !== current) {
      const ref = chapterRef(book.code, chapter);
      bookStore.goToChapter(ref, verseIds(version, ref)[0]);
    }
    closeSheet();
  };

  const toggleRead = (chapter: number) => {
    const ref = chapterRef(book.code, chapter);
    if (finished.has(chapter)) bookStore.markChapterUnread(ref);
    else bookStore.markChapterRead(ref, verseIds(version, ref));
    Haptics.selectionAsync();
  };

  return (
    <>
      <Stack.Screen options={{ title: book.name }} />
      {/* The ScrollView stays the screen's first child so the native header tracks it. */}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.bg.sheet }}
        contentContainerStyle={styles.content}
      >
        <View style={styles.progress}>
          <ThemedText variant="uiCallout" color={colors.text.secondary} style={styles.count}>
            {progress}
          </ThemedText>
          <ProgressBar value={total > 0 ? finished.size / total : 0} accessibilityLabel={progress} />
        </View>
        <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {tileSize > 0
            ? book.chapters.map(({ chapter }) => (
                <ChapterTile
                  key={chapter}
                  chapter={chapter}
                  size={tileSize}
                  finished={finished.has(chapter)}
                  current={chapter === current}
                  onPress={() => open(chapter)}
                  onToggleRead={() => toggleRead(chapter)}
                />
              ))
            : null}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.screenMargin,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  progress: { gap: spacing.sm },
  count: { fontVariant: ["tabular-nums"] },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
});
