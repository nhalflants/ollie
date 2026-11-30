import { useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { ThemedText } from "@/components/themed-text";
import { colors, layout, spacing, spring } from "@/theme";

type ActionRailProps = {
  amened: boolean;
  textColor: string;
  accentColor: string;
  onAmen: () => void;
};

/**
 * Right-hand action rail (design-system §7.3). MVP labels, no counts.
 * Only Amen works for now; Reflect, Share and Study open F3 sheet / F10 / F5 later.
 */
export function ActionRail({ amened, textColor, accentColor, onAmen }: ActionRailProps) {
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
    <View style={{ gap: spacing.s12, alignItems: "center" }}>
      <RailButton
        icon={amened ? "heart.fill" : "heart"}
        label="Amen"
        color={amened ? accentColor : textColor}
        accessibilityLabel={amened ? "Amen, sélectionné" : "Amen"}
        selected={amened}
        iconStyle={amenStyle}
        onPress={onAmen}
      />
      <RailButton icon="bubble.left" label="Méditer" color={textColor} accessibilityLabel="Méditer ce verset" />
      <RailButton icon="square.and.arrow.up" label="Partager" color={textColor} accessibilityLabel="Partager ce verset" />
      <RailButton icon="book.closed" label="Étudier" color={textColor} accessibilityLabel="Étudier ce verset" />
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
        gap: spacing.xxs,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Animated.View style={iconStyle}>
        <SymbolView name={icon} size={22} tintColor={color} />
      </Animated.View>
      <ThemedText
        variant="uiCaption"
        color={color}
        maxFontSizeMultiplier={1.3}
        style={{ textShadowColor: colors.railShadow, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}
