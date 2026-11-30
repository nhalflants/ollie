import { Stack } from "expo-router/stack";

import { useLargeTitleStackOptions } from "@/components/stack-options";

export default function DiscoverStack() {
  const screenOptions = useLargeTitleStackOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: "Découvrir" }} />
    </Stack>
  );
}
