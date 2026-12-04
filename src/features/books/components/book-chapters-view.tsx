import * as Haptics from "expo-haptics";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { ProgressBar } from "@/components/progress-bar";
import { ThemedText } from "@/components/themed-text";
import { bookStore, chapterRef, useBookProgress } from "@/domains/books";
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
  const bookProgress = useBookProgress(code);
  const [width, setWidth] = useState(0);

  if (!bookProgress) return <Stack.Screen options={{ title: "Livre" }} />;

  const { book, finishedChapters: finished, currentChapter: current } = bookProgress;
  const total = book.chapters.length;
  const progress = chapterProgressLabel(finished.size, total);
  const tileSize = width > 0 ? Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS) : 0;

  const open = (chapter: number) => {
    if (chapter !== current) bookStore.goToChapter(chapterRef(book.code, chapter));
    closeSheet();
  };

  const toggleRead = (chapter: number) => {
    const ref = chapterRef(book.code, chapter);
    if (finished.has(chapter)) bookStore.markChapterUnread(ref);
    else bookStore.markChapterRead(ref);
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
