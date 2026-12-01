import { useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { ThemedText } from "@/components/themed-text";
import { layout, spacing, spring, useColors } from "@/theme";

/**
 * Right-hand action rail (design-system §7.3). MVP labels, no counts.
 * Only Amen works for now; Reflect, Share and Study open F3 sheet / F10 / F5 later.
 */
export function ActionRail({ amened, onAmen }: { amened: boolean; onAmen: () => void }) {
  const colors = useColors();

  // §8.2 Amen: icon scales 1 → 1.25 → 1 with spring.pop when it turns on.
  const scale = useSharedValue(1);
  const wasAmened = useRef(amened);
  useEffect(() => {
    if (amened && !wasAmened.current) {
      scale.set(withSequence(withSpring(1.25, spring.pop), withSpring(1, spring.pop)));
    }
    wasAmened.current = amened;
  }, [amened, scale]);
  const amenStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={{ gap: spacing.md, alignItems: "center" }}>
      <RailButton
        icon={amened ? "heart.fill" : "heart"}
        label="Amen"
        color={amened ? colors.accent.primary : colors.text.primary}
        accessibilityLabel={amened ? "Amen, sélectionné" : "Amen"}
        selected={amened}
        iconStyle={amenStyle}
        onPress={onAmen}
      />
      <RailButton icon="bubble.left" label="Méditer" color={colors.text.primary} accessibilityLabel="Méditer ce verset" />
      <RailButton icon="square.and.arrow.up" label="Partager" color={colors.text.primary} accessibilityLabel="Partager ce verset" />
      <RailButton icon="book.closed" label="Étudier" color={colors.text.primary} accessibilityLabel="Étudier ce verset" />
    </View>
  );
}

type RailButtonProps = {
  icon: SFSymbol;
  label: string;
  color: string;
  accessibilityLabel: string;
  selected?: boolean;
  iconStyle?: ReturnType<typeof useAnimatedStyle>;
  onPress?: () => void;
};

function RailButton({ icon, label, color, accessibilityLabel, selected, iconStyle, onPress }: RailButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        minWidth: layout.hitTarget,
        minHeight: layout.hitTarget,
        alignItems: "center",
        justifyContent: "center",
        gap: spacing.xs,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Animated.View style={iconStyle}>
        <SymbolView name={icon} size={22} tintColor={color} />
      </Animated.View>
      {/* Chrome labels are capped so the rail never covers the verse at large text sizes. */}
      <ThemedText variant="uiCaption" color={color} maxFontSizeMultiplier={1.3}>
        {label}
      </ThemedText>
    </Pressable>
  );
}
