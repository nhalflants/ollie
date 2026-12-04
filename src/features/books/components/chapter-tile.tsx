import { SymbolView } from "expo-symbols";
import { ActionSheetIOS, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { radius, spacing, useColors } from "@/theme";

import { chapterTileLabel, markActionLabel } from "../utils";

type ChapterTileProps = {
  chapter: number;
  /** Side of the square tile, in points. */
  size: number;
  /** Every verse read (F3 rule): a quiet gold check. */
  finished: boolean;
  /** The chapter Lire is on: filled tile. */
  current: boolean;
  onPress: () => void;
  /** Mark as read, or as unread when finished. */
  onToggleRead: () => void;
};

/**
 * A chapter on the chapter page (spec 2026-12-04-chapter-picker-design): the number, a check when finished, the
 * current chapter filled. A long-press opens a native action sheet to mark it read or unread; VoiceOver gets the
 * same action as a custom action. (An @expo/ui ContextMenu around the tile never received the long-press: the RN
 * Pressable inside RNHostView took it as a tap.)
 */
export function ChapterTile({ chapter, size, finished, current, onPress, onToggleRead }: ChapterTileProps) {
  const colors = useColors();
  const action = markActionLabel(finished);

  const openMenu = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [action, "Annuler"], cancelButtonIndex: 1, title: `Chapitre ${chapter}` },
      (index) => {
        if (index === 0) onToggleRead();
      },
    );

  return (
    <Pressable
      onPress={onPress}
      onLongPress={openMenu}
      accessibilityRole="button"
      accessibilityLabel={chapterTileLabel(chapter, finished, current)}
      accessibilityActions={[{ name: "toggleRead", label: action }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === "toggleRead") onToggleRead();
      }}
      style={({ pressed }) => [
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: current ? colors.text.primary : colors.bg.inset,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {/* «150» must stay on one line at the largest text sizes: shrink to fit the tile instead of wrapping. */}
      <ThemedText
        variant="uiTitle"
        color={current ? colors.bg.app : colors.text.primary}
        style={styles.number}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {chapter}
      </ThemedText>
      {finished ? (
        <View style={styles.check}>
          <SymbolView name="checkmark" size={12} weight="bold" tintColor={colors.accent.primary} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.md,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  number: { fontVariant: ["tabular-nums"], paddingHorizontal: 4 },
  check: { position: "absolute", top: spacing.xs + 2, right: spacing.xs + 2 },
});
