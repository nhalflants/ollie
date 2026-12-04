import { router, Stack } from "expo-router";
import { useMemo, useState } from "react";
import { SectionList, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { bookList, isBookFinished, parseVerseKey, useBookStore, verseIds } from "@/domains/books";
import { layout, spacing, useColors } from "@/theme";

import { bookSections, noMatchMessage } from "../utils";
import { BookRow } from "./book-row";

/**
 * The book picker sheet, /books (F7, spec 2026-12-03-book-picker-design): the version's books in two testament
 * sections, searchable from the native header search bar, with a check on finished books and a dot on the book
 * being read. A book pushes its chapter screen inside the sheet.
 */
export function BookListView() {
  const colors = useColors();
  const version = useBookStore((s) => s.version);
  const read = useBookStore((s) => s.read);
  const resume = useBookStore((s) => s.resume);
  const [query, setQuery] = useState("");

  const books = useMemo(() => bookList(version), [version]);
  const finished = useMemo(
    () => new Set(books.filter((b) => isBookFinished(b, read, (ref) => verseIds(version, ref))).map((b) => b.code)),
    [books, read, version],
  );
  const current = (resume ? parseVerseKey(resume)?.book : null) ?? null;
  const sections = useMemo(() => bookSections(books, query), [books, query]);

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
        sections={sections}
        keyExtractor={(b) => b.code}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        style={{ backgroundColor: colors.bg.sheet }}
        contentContainerStyle={styles.content}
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
