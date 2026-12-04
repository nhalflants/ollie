import { Image } from "expo-image";
import { View } from "react-native";

import { treeFrame, type TreeStage } from "@/components/plan-tree-frame";

const IMAGES: Record<TreeStage, number> = {
  1: require("@/assets/images/oliva/oliva-growth-1-seed.png"),
  2: require("@/assets/images/oliva/oliva-growth-2-sprout.png"),
  3: require("@/assets/images/oliva/oliva-growth-3-seedling.png"),
  4: require("@/assets/images/oliva/oliva-growth-4-oliva.png"),
  5: require("@/assets/images/oliva/oliva-growth-5-grown.png"),
};

export function growthStage(days: number): TreeStage {
  return days >= 100 ? 5 : days >= 30 ? 4 : days >= 7 ? 3 : days >= 1 ? 2 : 1;
}

/** Crop the 200 pt canvas so the seed is legible even in the compact card. */
export function OlivaGrowth({ days, size }: { days: number; size: number }) {
  const stage = growthStage(days);
  const frame = treeFrame(stage, size);
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={IMAGES[stage]} contentFit="contain" style={{ position: "absolute", width: frame.canvas, height: frame.canvas, left: frame.left, top: frame.top }} />
    </View>
  );
}
