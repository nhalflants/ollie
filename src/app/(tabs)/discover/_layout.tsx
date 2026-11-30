import { Stack } from "expo-router/stack";

import { largeTitleStackOptions } from "@/components/stack-options";

export default function DiscoverStack() {
  return (
    <Stack screenOptions={largeTitleStackOptions}>
      <Stack.Screen name="index" options={{ title: "Découvrir" }} />
    </Stack>
  );
}
