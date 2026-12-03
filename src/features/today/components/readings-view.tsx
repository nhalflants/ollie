import { Fragment, useRef } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { getChapter } from "@/domains/books";
import { localDateKey, readingVerses, useDailyReadings } from "@/domains/daily-readings";
import { layout, spacing, useColors } from "@/theme";
import { longDate, partIndex, readingParts } from "../utils";

/**
 * The day's readings in full, in JND (spec 2026-12-03-daily-readings-design): every reading, then the Gospel,
 * opened at `part`. Verse numbers show but do nothing. Reading here never marks verses read, moves the resume
 * point or shows likes.
 */
export function ReadingsView({ part }: { part?: string }) {
  const colors = useColors();
  const { data, isError } = useDailyReadings();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<(number | undefined)[]>([]);
  const scrolled = useRef(false);

  const background = { backgroundColor: colors.bg.app };
  if (!data) {
    // Loading shows nothing; a failure (e.g. the page restored after the app was killed, offline) one plain line.
    return (
      <ScrollView style={background} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        {isError ? (
          <>
            <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
              {longDate(localDateKey(new Date()))}
            </ThemedText>
            <ThemedText color={colors.text.secondary}>Les lectures ne sont pas disponibles pour le moment.</ThemedText>
          </>
        ) : null}
      </ScrollView>
    );
  }

  const parts = readingParts(data);
  const target = partIndex(parts, part);

  // Once every section has been laid out, jump to the tapped one, a single time.
  const onSectionLayout = (index: number, y: number) => {
    offsets.current[index] = y;
    const measured = parts.every((_, i) => offsets.current[i] !== undefined);
    if (scrolled.current || !measured) return;
    scrolled.current = true;
    if (target > 0) scrollRef.current?.scrollTo({ y: offsets.current[target] ?? 0, animated: false });
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={background}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
        {longDate(data.date)}
      </ThemedText>
      {parts.map(({ part: id, label, reading }, index) => (
        <View key={id} style={styles.section} onLayout={(e) => onSectionLayout(index, e.nativeEvent.layout.y)}>
          <ThemedText variant="uiTitle">
            {label} · {reading.reference}
          </ThemedText>
          {reading.complete ? (
            readingVerses(reading, (ref) => getChapter("jnd", ref)).map((block, blockIndex) => (
              <Fragment key={block[0]?.key ?? blockIndex}>
                {blockIndex > 0 ? (
                  <ThemedText color={colors.text.tertiary} style={styles.gap} accessibilityLabel="Versets omis">
                    · · ·
                  </ThemedText>
                ) : null}
                <ThemedText variant="scriptureCard">
                  {block.map((verse) => (
                    <Fragment key={verse.key}>
                      <ThemedText variant="uiCaption" color={colors.text.tertiary}>
                        {verse.label}{" "}
                      </ThemedText>
                      {verse.text}{" "}
                    </Fragment>
                  ))}
                </ThemedText>
              </Fragment>
            ))
          ) : (
            <ThemedText color={colors.text.secondary}>Ce texte n’est pas dans la traduction Darby.</ThemedText>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: layout.screenMargin, gap: spacing.xl },
  section: { gap: spacing.sm },
  gap: { textAlign: "center" },
});
