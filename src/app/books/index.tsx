import { Link, router, Stack } from "expo-router";
import { ScrollView } from "react-native";

import { ThemedText } from "@/components/themed-text";

/** Temporary body (Task 1 spike): replaced by BookListView. */
export default function BooksRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: "Rechercher un livre",
            hideWhenScrolling: false,
            onChangeText: (e) => console.log("[books] search", e.nativeEvent.text),
          },
        }}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Fermer" onPress={() => router.back()} />
      </Stack.Toolbar>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <Link href="/books/GEN">
          <ThemedText>Genèse</ThemedText>
        </Link>
      </ScrollView>
    </>
  );
}
