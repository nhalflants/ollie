import { Image } from "expo-image";

/** 1 seed · 2 sprout · 3 seedling · 4 flourishing · 5 grown (the plans domain's TreeStage). */
type Stage = 1 | 2 | 3 | 4 | 5;

// Only the faceless growth paintings: a plan's tree is never Oliva (foundations §5, "One Oliva").
// oliva-growth-4-oliva (face) and oliva-growth-5-grown (Oliva's back) are deliberately left out.
const TREE_IMAGES: Record<Stage, number> = {
  1: require("@/assets/images/oliva/oliva-growth-1-seed.png"),
  2: require("@/assets/images/oliva/oliva-growth-2-sprout.png"),
  3: require("@/assets/images/oliva/oliva-growth-3-seedling.png"),
  4: require("@/assets/images/oliva/oliva-growth-4-flourishing.png"),
  5: require("@/assets/images/oliva/oliva-growth-5-flourishing.png"),
};

/**
 * A reading plan's tree at its growth stage, `size` pt square. Decorative: the text around it
 * carries the progress for VoiceOver. Swap TREE_IMAGES when real olive-tree art exists.
 */
export function PlanTree({ stage, size }: { stage: Stage; size: number }) {
  return (
    <Image
      source={TREE_IMAGES[stage]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
