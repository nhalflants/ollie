import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { layout, spacing, useColors } from "@/theme";

/** One shelf: an optional eyebrow, a heading, then a horizontal row of cards (`children`). */
export function PlanShelf({ label, title, children }: { label?: string; title: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.shelf}>
      <View style={styles.heading}>
        {label ? (
          <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
            {label}
          </ThemedText>
        ) : null}
        <ThemedText variant="displayM" accessibilityRole="header">
          {title}
        </ThemedText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: spacing.md },
  heading: { gap: spacing.xs, paddingHorizontal: layout.screenMargin },
  row: { gap: spacing.md, paddingHorizontal: layout.screenMargin, alignItems: "flex-start" },
});
