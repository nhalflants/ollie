import { Image } from "expo-image";
import { View } from "react-native";

import { treeFrame, type TreeStage } from "./plan-tree-frame";

// Only the faceless growth paintings: a plan's tree is never Oliva (foundations §5, "One Oliva").
// oliva-growth-4-oliva (face) and oliva-growth-5-grown (Oliva's back) are deliberately left out.
const TREE_IMAGES: Record<TreeStage, number> = {
  1: require("@/assets/images/oliva/oliva-growth-1-seed.png"),
  2: require("@/assets/images/oliva/oliva-growth-2-sprout.png"),
  3: require("@/assets/images/oliva/oliva-growth-3-seedling.png"),
  4: require("@/assets/images/oliva/oliva-growth-4-flourishing.png"),
  5: require("@/assets/images/oliva/oliva-growth-5-flourishing.png"),
};

/**
 * A reading plan's tree at its growth stage, centred in a `size` pt square: each painting is
 * cropped to its drawing (plan-tree-frame.ts), so the seed isn't a speck at the bottom.
 * Decorative: the text around it carries the progress for VoiceOver.
 */
export function PlanTree({ stage, size }: { stage: TreeStage; size: number }) {
  const { canvas, left, top } = treeFrame(stage, size);
  return (
    <View
      style={{ width: size, height: size, overflow: "hidden" }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={TREE_IMAGES[stage]}
        style={{ position: "absolute", left, top, width: canvas, height: canvas }}
        contentFit="contain"
      />
    </View>
  );
}
