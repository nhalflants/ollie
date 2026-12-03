import { router, Stack } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { SectionList, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { bookList, isBookFinished, parseVerseKey, useBookStore, verseIds, type BookSummary } from "@/domains/books";
import { layout, spacing, useColors } from "@/theme";

import { bookLocation, bookSections, noMatchMessage, type BookSection } from "../utils";
import { BookRow } from "./book-row";

/** Every row renders at once (≤ 74 books), so scrolling to the current book never misses. */
const RENDER_ALL = 80;
const MAX_SCROLL_RETRIES = 5;

/**
 * The book picker sheet, /books (F7, spec 2026-12-03-book-picker-design): the version's books in two testament
 * sections, searchable from the native header search bar, with a check on finished books. Opens on the book
 * being read; a book pushes its chapter screen inside the sheet.
 */
export function BookListView() {
  const colors = useColors();
  const version = useBookStore((s) => s.version);
  const read = useBookStore((s) => s.read);
  const resume = useBookStore((s) => s.resume);
  const [query, setQuery] = useState("");
  const listRef = useRef<SectionList<BookSummary, BookSection>>(null);
  const scrolled = useRef(false);

  const books = useMemo(() => bookList(version), [version]);
  const finished = useMemo(
    () => new Set(books.filter((b) => isBookFinished(b, read, (ref) => verseIds(version, ref))).map((b) => b.code)),
    [books, read, version],
  );
  const current = (resume ? parseVerseKey(resume)?.book : null) ?? null;
  const sections = useMemo(() => bookSections(books, query), [books, query]);

  // Opens on the book being read. Rows may not be measured yet on the first layout: retry a few frames later.
  // Only the unfiltered list is scrolled: once the reader types, the sections (and indices) change, so retries stop.
  const scrollAttempts = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const location = query ? null : bookLocation(sections, current);
  // Retries run later, so they read the latest location (null once a query narrows the list).
  const latestLocation = useRef(location);
  useEffect(() => {
    latestLocation.current = location;
  });
  const scrollTo = (target: typeof location) => {
    if (target) listRef.current?.scrollToLocation({ ...target, animated: false, viewPosition: 0.3 });
  };
  const scrollOnFirstLayout = () => {
    if (scrolled.current) return;
    scrolled.current = true;
    scrollTo(location);
  };
  const retryScroll = () => {
    if (scrollAttempts.current++ >= MAX_SCROLL_RETRIES) return;
    retryTimer.current = setTimeout(() => scrollTo(latestLocation.current), 50);
  };
  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    },
    [],
  );

  return (
    <>
      <Stack.SearchBar
        placeholder="Rechercher un livre"
        hideWhenScrolling={false}
        onChangeText={(e) => setQuery(e.nativeEvent.text)}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Fermer" onPress={() => router.back()} />
      </Stack.Toolbar>
      {/* The list stays the screen's first child so the native header tracks it. */}
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={(b) => b.code}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        initialNumToRender={RENDER_ALL}
        stickySectionHeadersEnabled={false}
        style={{ backgroundColor: colors.bg.sheet }}
        contentContainerStyle={styles.content}
        onLayout={scrollOnFirstLayout}
        onScrollToIndexFailed={retryScroll}
        renderSectionHeader={({ section }) => (
          <View style={[styles.header, { backgroundColor: colors.bg.sheet }]}>
            <ThemedText variant="uiTitle" accessibilityRole="header">
              {section.title}
            </ThemedText>
          </View>
        )}
        renderItem={({ item }) => (
          <BookRow
            book={item}
            finished={finished.has(item.code)}
            current={item.code === current}
            onPress={() => router.push({ pathname: "/books/[book]", params: { book: item.code } })}
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border.hairline }]} />
        )}
        ListEmptyComponent={
          <ThemedText color={colors.text.secondary} style={styles.empty}>
            {noMatchMessage(query)}
          </ThemedText>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  header: {
    paddingHorizontal: layout.screenMargin,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: layout.screenMargin },
  empty: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.xl, textAlign: "center" },
});
