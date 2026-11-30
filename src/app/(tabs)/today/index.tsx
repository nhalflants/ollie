import { router } from "expo-router";
import { ScrollView } from "react-native";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { colors, layout, spacing } from "@/theme";

/** Today (F2) — placeholder until the daily home is built. */
export default function TodayScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bgApp }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.md }}
    >
      <Card>
        <ThemedText variant="displayM">Bientôt ici</ThemedText>
        <ThemedText color={colors.textSecondary}>
          Le verset du jour, ta lecture en cours et ta semaine dans la Parole.
        </ThemedText>
      </Card>
      <Button title="Reprendre la lecture" onPress={() => router.navigate("/")} />
    </ScrollView>
  );
}
