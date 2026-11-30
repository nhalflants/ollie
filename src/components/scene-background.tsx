import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, ReduceMotion, useReducedMotion } from "react-native-reanimated";

import { colors, duration, easing, scenes, type SceneName } from "@/theme";

type Layer = { id: number; name: SceneName };

/**
 * Full-screen scene behind the feed (design-system §3).
 * Rendered once behind the scroll view; when `scene` changes the new scene cross-fades in
 * over the old one (600 ms, or 200 ms with Reduce Motion), then the old layer is dropped.
 */
export function SceneBackground({ scene }: { scene: SceneName }) {
  const reduceMotion = useReducedMotion();
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, name: scene }]);

  // Adjusting state during render when the prop changes (React's recommended pattern).
  const top = layers[layers.length - 1];
  if (top.name !== scene) {
    setLayers([top, { id: top.id + 1, name: scene }]);
  }

  const fadeMs = reduceMotion ? 200 : duration.fade;

  useEffect(() => {
    if (layers.length < 2) return;
    const timer = setTimeout(() => setLayers((current) => current.slice(-1)), fadeMs + 50);
    return () => clearTimeout(timer);
  }, [layers, fadeMs]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layers.map((layer) => (
        <Animated.View
          key={layer.id}
          style={StyleSheet.absoluteFill}
          entering={
            layer.id === 0
              ? undefined
              : FadeIn.duration(fadeMs).easing(easing.inOut).reduceMotion(ReduceMotion.Never)
          }
        >
          <SceneLayer name={layer.name} animateStars={!reduceMotion} />
        </Animated.View>
      ))}
    </View>
  );
}

function SceneLayer({ name, animateStars }: { name: SceneName; animateStars: boolean }) {
  const scene = scenes[name];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: scene.base, backgroundImage: scene.backgroundImage }]}>
      {scene.stars ? <Stars animate={animateStars} /> : null}
    </View>
  );
}

// §3.1 cosmos: 6–12 static points, 1–1.4 pt, white at 35–60% opacity, slow random twinkle.
// Positions are fixed (percent of the screen) so the sky doesn't jump between renders.
const STARS = [
  { x: 12, y: 8, size: 1.2, opacity: 0.5, period: 5200 },
  { x: 78, y: 6, size: 1.4, opacity: 0.6, period: 6100 },
  { x: 33, y: 17, size: 1, opacity: 0.4, period: 4400 },
  { x: 64, y: 22, size: 1.2, opacity: 0.45, period: 6800 },
  { x: 88, y: 31, size: 1, opacity: 0.35, period: 5600 },
  { x: 21, y: 36, size: 1.4, opacity: 0.55, period: 4900 },
  { x: 52, y: 11, size: 1, opacity: 0.4, period: 7000 },
  { x: 7, y: 58, size: 1.2, opacity: 0.35, period: 6300 },
  { x: 92, y: 64, size: 1, opacity: 0.4, period: 5100 },
  { x: 44, y: 72, size: 1.2, opacity: 0.35, period: 4600 },
];

function Stars({ animate }: { animate: boolean }) {
  return (
    <>
      {STARS.map((star, i) => (
        <Animated.View
          key={i}
          style={[
            {
              position: "absolute",
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              borderRadius: star.size / 2,
              backgroundColor: colors.star,
              opacity: star.opacity,
            },
            animate && {
              animationName: { from: { opacity: star.opacity }, to: { opacity: star.opacity * 0.3 } },
              animationDuration: star.period,
              animationIterationCount: "infinite",
              animationDirection: "alternate",
              animationTimingFunction: "ease-in-out",
            },
          ]}
        />
      ))}
    </>
  );
}
