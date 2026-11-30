import { Stack } from "expo-router/stack";

import { largeTitleStackOptions } from "@/components/stack-options";

export default function TodayStack() {
  return (
    <Stack screenOptions={largeTitleStackOptions}>
      <Stack.Screen name="index" options={{ title: "Aujourd’hui" }} />
    </Stack>
  );
}
