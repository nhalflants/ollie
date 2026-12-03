import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { ThemedText } from "@/components/themed-text";

/** Temporary body (Task 1 spike): replaced by BookChaptersView. */
export default function BookRoute() {
  const { book } = useLocalSearchParams<{ book: string }>();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ThemedText>{book}</ThemedText>
    </View>
  );
}
