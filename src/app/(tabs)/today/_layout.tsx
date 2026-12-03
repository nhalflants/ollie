import { Stack } from "expo-router/stack";

import { useLargeTitleStackOptions } from "@/components/stack-options";

export default function TodayStack() {
  const screenOptions = useLargeTitleStackOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: "Aujourd’hui" }} />
      <Stack.Screen name="readings" options={{ title: "", headerLargeTitle: false, headerBackTitle: "Aujourd’hui" }} />
    </Stack>
  );
}
