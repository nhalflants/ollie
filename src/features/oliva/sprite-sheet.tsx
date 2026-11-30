import { useEffect, useMemo } from "react";
import { View } from "react-native";
import { Image, type ImageRef } from "expo-image";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

/**
 * The part of a sprite atlas (the JSON exported next to each sheet, docs/brand/oliva-celebration.md)
 * the player reads. Frames are listed in play order, left to right then top to bottom.
 */
export type SpriteAtlas = {
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number }; duration: number }>;
  meta: { size: { w: number; h: number } };
};

/** Total length in ms: the sum of the frame durations. */
export function spriteDuration(atlas: SpriteAtlas): number {
  return Object.values(atlas.frames).reduce((sum, f) => sum + f.duration, 0);
}

type SpriteSheetProps = {
  /** The sheet: require("…/oliva-celebration-512.png"), or an ImageRef already decoded with useImage. */
  image: number | ImageRef;
  atlas: SpriteAtlas;
  /** Display size of one square frame, in pt. */
  size: number;
  /** true: play once from the first frame and hold the last. false: show the last frame, still. */
  play: boolean;
  /** Called once when playback starts. */
  onStart?: () => void;
  accessibilityLabel?: string;
};

/**
 * Plays a sprite sheet once and holds its last frame; never loops (design-system §8.3).
 * The sheet sits inside a clipped frame-sized window and moves with a transform, so the frame
 * is picked on the UI thread with no React render per frame. The frame rate is taken as even
 * over the atlas's total duration (the delivered frames are 41–42 ms).
 */
export function SpriteSheet({ image, atlas, size, play, onStart, accessibilityLabel }: SpriteSheetProps) {
  const { count, columns, rows, total } = useMemo(() => {
    const frames = Object.values(atlas.frames);
    const { w, h } = frames[0].frame;
    return { count: frames.length, columns: atlas.meta.size.w / w, rows: atlas.meta.size.h / h, total: spriteDuration(atlas) };
  }, [atlas]);

  const frame = useSharedValue(count - 1);
  useEffect(() => {
    if (!play) {
      cancelAnimation(frame);
      frame.set(count - 1);
      return;
    }
    frame.set(0);
    frame.set(withTiming(count, { duration: total, easing: Easing.linear }));
    onStart?.();
    // onStart is a callback for the moment play turns on, not a reason to restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, count, total, frame]);

  const sheetStyle = useAnimatedStyle(() => {
    const f = Math.min(count - 1, Math.floor(frame.get()));
    return {
      transform: [{ translateX: -(f % columns) * size }, { translateY: -Math.floor(f / columns) * size }],
    };
  });

  return (
    <View
      style={{ width: size, height: size, overflow: "hidden" }}
      accessible={accessibilityLabel !== undefined}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[{ width: size * columns, height: size * rows }, sheetStyle]}>
        <Image source={image} style={{ width: "100%", height: "100%" }} contentFit="fill" transition={null} />
      </Animated.View>
    </View>
  );
}
