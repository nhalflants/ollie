import { Image, type ImageSource } from "expo-image";
import { View } from "react-native";

import { radius, useColors } from "@/theme";
import { PlantGrowth } from "./plant-growth";

/**
 * Art for each plan, by the catalogue's `image` key. Empty until plan art exists: Metro needs
 * static require() calls, so new art is added here, never loaded from a dynamic path.
 */
const PLAN_IMAGES: Record<string, ImageSource> = {};

/** A plan's artwork, or the fallback: an inset panel with the plan's grown Oliva in the middle. */
export function PlanArtwork({ image, height }: { image: string; height: number }) {
  const colors = useColors();
  const source = PLAN_IMAGES[image];
  const frame = { height, borderRadius: radius.md, borderCurve: "continuous" as const, overflow: "hidden" as const };

  if (source) {
    return <Image source={source} style={frame} contentFit="cover" accessible={false} />;
  }
  return (
    <View style={[frame, { backgroundColor: colors.bg.inset, alignItems: "center", justifyContent: "center" }]}>
      <PlantGrowth stage={5} size={height * 0.55} />
    </View>
  );
}
