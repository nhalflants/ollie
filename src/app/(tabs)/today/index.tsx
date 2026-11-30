import { router } from "expo-router";
import { ScrollView } from "react-native";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { layout, spacing, useColors } from "@/theme";

/** Today (F2) — placeholder until the daily home is built. */
export default function TodayScreen() {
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
          Le verset du jour, ta lecture en cours et ta semaine dans la Parole.
        </ThemedText>
      </Card>
      <Button title="Reprendre la lecture" onPress={() => router.navigate("/")} />
    </ScrollView>
  );
}
