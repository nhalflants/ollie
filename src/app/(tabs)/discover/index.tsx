import { ScrollView } from "react-native";

import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { colors, layout, spacing } from "@/theme";

/** Discover (F9) — placeholder until search, "start here" and saved items are built. */
export default function DiscoverScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bgApp }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.md }}
    >
      <Card>
        <ThemedText variant="displayM">Bientôt ici</ThemedText>
        <ThemedText color={colors.textSecondary}>
          La recherche, des points de départ et les versets que tu as gardés.
        </ThemedText>
      </Card>
    </ScrollView>
  );
}
