import { View } from "react-native";
import { SymbolView } from "expo-symbols";

import { Pill } from "@/components/pill";
import { ThemedText } from "@/components/themed-text";
import { layout, spacing } from "@/theme";

type TopBarProps = {
  bookName: string;
  chapter: number;
  /** "3 / 31", or null to hide the position pill (on Selah). */
  position: string | null;
  tone: "dark" | "light";
  textColor: string;
};

/** Feed top bar (design-system §7.5): chapter pill on the left, position pill on the right. */
export function TopBar({ bookName, chapter, position, tone, textColor }: TopBarProps) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: layout.screenMargin,
        gap: spacing.sm,
      }}
    >
      <Pill
        tone={tone}
        accessibilityLabel={`${bookName} ${chapter}`}
        accessibilityHint="Choisir un chapitre (bientôt disponible)"
        onPress={() => {
          // F7 chapter picker — not built yet.
        }}
      >
        <ThemedText variant="uiCallout" color={textColor}>
          {`${bookName} ${chapter}`}
        </ThemedText>
        <SymbolView name="chevron.down" size={10} weight="semibold" tintColor={textColor} />
      </Pill>
      {position ? (
        <Pill tone={tone}>
          <ThemedText
            variant="uiCallout"
            color={textColor}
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
