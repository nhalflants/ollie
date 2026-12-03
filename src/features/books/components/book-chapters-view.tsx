import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { BOOK_CODES, bookName, useBookStore, type BookCode } from "@/domains/books";
import { layout, useColors } from "@/theme";

const isBookCode = (code: string): code is BookCode => (BOOK_CODES as readonly string[]).includes(code);

/** A book's chapter screen, /books/[book], pushed inside the picker sheet. Placeholder until the chapter choice (F7). */
export function BookChaptersView({ code }: { code: string }) {
  const colors = useColors();
  const version = useBookStore((s) => s.version);
  const title = (isBookCode(code) ? bookName(version, code) : null) ?? "Livre";

  return (
    <>
      <Stack.Screen options={{ title }} />
      <View style={[styles.body, { backgroundColor: colors.bg.sheet }]}>
        <ThemedText color={colors.text.secondary} style={styles.text}>
          Le choix du chapitre arrive bientôt.
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: layout.screenMargin },
  text: { textAlign: "center" },
});
