import { Stack } from "expo-router";

import { useColors } from "@/theme";

/** The book picker sheet (F7): the book list, then a book's chapter screen pushed inside the sheet. */
export default function BooksLayout() {
  const colors = useColors();
  return (
    <Stack screenOptions={{ headerShown: true, contentStyle: { backgroundColor: colors.bg.sheet } }}>
      <Stack.Screen name="index" options={{ title: "Livres" }} />
      <Stack.Screen name="[book]" />
    </Stack>
  );
}
