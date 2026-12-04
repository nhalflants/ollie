import { View } from "react-native";
import { SymbolView } from "expo-symbols";

import { Pill } from "@/components/pill";
import { ThemedText } from "@/components/themed-text";
import { layout, spacing, useColors } from "@/theme";

type TopBarProps = {
  bookName: string;
  chapter: number;
  /** "3 / 31", or null to hide the position pill (on the chapter end). */
  position: string | null;
  /** VoiceOver action «Chapitre précédent» (the visual way back is a pull down on verse 1). */
  onPreviousChapter?: () => void;
  /** Lire: the book pill opens the book picker (F7). Without it the pill is not pressable (plan reading). */
  onChooseBook?: () => void;
  /** Space for an overlaid native header action. */
  rightClearance?: number;
};

/** Feed top bar (design-system §7.5): book pill ("Genèse 3") on the left, position pill on the right. */
export function TopBar({ bookName, chapter, position, onPreviousChapter, onChooseBook, rightClearance = 0 }: TopBarProps) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: layout.screenMargin,
        paddingRight: layout.screenMargin + rightClearance,
        gap: spacing.sm,
      }}
    >
      <Pill
        accessibilityLabel={`${bookName} ${chapter}`}
        accessibilityHint={onChooseBook ? "Choisir un livre" : undefined}
        accessibilityActions={onPreviousChapter ? [{ name: "previous", label: "Chapitre précédent" }] : undefined}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === "previous") onPreviousChapter?.();
        }}
        onPress={onChooseBook}
      >
        <ThemedText variant="uiCallout" maxFontSizeMultiplier={1.4}>{`${bookName} ${chapter}`}</ThemedText>
        {onChooseBook ? <SymbolView name="chevron.down" size={10} weight="semibold" tintColor={colors.text.primary} /> : null}
      </Pill>
      {position ? (
        <Pill>
          <ThemedText
            variant="uiCallout"
            maxFontSizeMultiplier={1.4}
            style={{ fontVariant: ["tabular-nums"] }}
            accessibilityLabel={`Verset ${position.replace(" / ", " sur ")}`}
          >
            {position}
          </ThemedText>
        </Pill>
      ) : null}
    </View>
  );
}
