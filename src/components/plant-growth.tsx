import { Image } from "expo-image"
import { View } from "react-native"

import type { GrowthStage } from "@/domains/streak"

import { treeFrame } from "./plant-growth-frame"

// Every growing Oliva uses the same paintings: the reader's own (total reading days) and each reading plan's.
const IMAGES: Record<GrowthStage, number> = {
  1: require("@/assets/images/oliva/oliva-growth-1-seed.png"),
  2: require("@/assets/images/oliva/oliva-growth-2-sprout.png"),
  3: require("@/assets/images/oliva/oliva-growth-3-seedling.png"),
  4: require("@/assets/images/oliva/oliva-growth-4-flourishing.png"),
  5: require("@/assets/images/oliva/oliva-growth-5-grown.png"),
}

/**
 * Oliva at a growth stage, centred in a `size` pt square: each painting is cropped to its drawing
 * (plant-growth-frame.ts), so the seed isn't a speck at the bottom.
 * Decorative: the text around it carries the progress for VoiceOver.
 */
export function PlantGrowth({
  stage,
  size,
}: {
  stage: GrowthStage
  size: number
}) {
  const { canvas, left, top } = treeFrame(stage, size)
  return (
    <View
      style={{ width: size, height: size, overflow: "hidden" }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={IMAGES[stage]}
        style={{
          position: "absolute",
          left,
          top,
          width: canvas,
          height: canvas,
        }}
        contentFit="contain"
      />
    </View>
  )
}
