import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { BookSummary } from "@/domains/books";
import { layout, spacing, useColors } from "@/theme";

import { chapterCountLabel } from "../utils";

type BookRowProps = {
  book: BookSummary;
  /** Every chapter finished (F3 rule): a quiet check, never a score. */
  finished: boolean;
  /** The book being read in Lire. */
  current: boolean;
  onPress: () => void;
};

/** A book in the picker: name, chapter count and, when finished, a check (spec 2026-12-03-book-picker-design). */
export function BookRow({ book, finished, current, onPress }: BookRowProps) {
  const colors = useColors();
  const count = chapterCountLabel(book.chapters.length);
  const label = [book.name, count, finished ? "lu" : null, current ? "en cours de lecture" : null]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bg.inset }]}
    >
      <View style={styles.leading}>
        {/* Gold is too light for text on the sheet (≈1.6:1), so the current book gets a dot and a heavier name. */}
        {current ? <View style={[styles.dot, { backgroundColor: colors.accent.primary }]} /> : null}
        <ThemedText style={[styles.name, current && styles.currentName]} numberOfLines={1}>
          {book.name}
        </ThemedText>
      </View>
      <View style={styles.trailing}>
        <ThemedText variant="uiCallout" color={colors.text.secondary} style={styles.count}>
          {count}
        </ThemedText>
        {finished ? <SymbolView name="checkmark.circle.fill" size={18} tintColor={colors.state.success} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: layout.screenMargin,
    paddingVertical: spacing.sm,
  },
  leading: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { flexShrink: 1 },
  currentName: { fontWeight: "600" },
  trailing: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  count: { fontVariant: ["tabular-nums"] },
});
