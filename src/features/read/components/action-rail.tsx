import { useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { ThemedText } from "@/components/themed-text";
import { layout, spacing, spring, useColors } from "@/theme";

/**
 * Right-hand action rail (design-system §7.3). MVP labels, no counts.
 * Only J'aime works for now; Reflect, Share and Study open F3 sheet / F10 / F5 later.
 */
export function ActionRail({ liked, onLike }: { liked: boolean; onLike: () => void }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();

  // §3.2 Like: the heart scales 1 → 1.15 → 1 with spring.pop when it turns on (not with Reduce Motion).
  const scale = useSharedValue(1);
  const wasLiked = useRef(liked);
  useEffect(() => {
    if (liked && !wasLiked.current && !reduceMotion) {
      scale.set(withSequence(withSpring(1.15, spring.pop), withSpring(1, spring.pop)));
    }
    wasLiked.current = liked;
  }, [liked, reduceMotion, scale]);
  const likeStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={{ gap: spacing.md, alignItems: "center" }}>
      <RailButton
        icon={liked ? "heart.fill" : "heart"}
        label="J'aime"
        color={liked ? colors.accent.like : colors.text.primary}
        accessibilityLabel={liked ? "J'aime, sélectionné" : "J'aime"}
        selected={liked}
        iconStyle={likeStyle}
        onPress={onLike}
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
