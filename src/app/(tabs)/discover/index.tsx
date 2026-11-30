import { ScrollView } from "react-native";

import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { layout, spacing, useColors } from "@/theme";

/** Discover (F9) — placeholder until search, "start here" and saved items are built. */
export default function DiscoverScreen() {
  const colors = useColors();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.lg }}
    >
      <Card>
        <ThemedText variant="displayM">Bientôt ici</ThemedText>
        <ThemedText color={colors.text.secondary}>
          La recherche, des points de départ et les versets que tu as gardés.
        </ThemedText>
      </Card>
    </ScrollView>
  );
}
