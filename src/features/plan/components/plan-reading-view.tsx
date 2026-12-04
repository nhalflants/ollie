import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useCelebrationSheet } from "@/components/oliva/celebration";
import { useBookName } from "@/domains/books";
import { planSummary, usePlanStore } from "@/domains/plans";
import { VerseFeed, type EndSlideProps } from "@/features/read/components/verse-feed";
import { layout, spacing, useColors } from "@/theme";
import { OLIVA_SIZE } from "../constants";
import { usePlanDaySession } from "../hooks/use-plan-day-session";
import { DayCompleteSlide } from "./day-complete-slide";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

/** Plan reading, /plan/[id]/read (F16, spec 2026-12-01-plan-reading): the verse feed over day d's chapters. */
export function PlanReadingView({ id }: { id: string }) {
  const colors = useColors();
  const reading = usePlanDaySession(id);
  const bookName = useBookName();
  const progress = usePlanStore((s) => s.progress[id]);
  const sheet = useCelebrationSheet(OLIVA_SIZE);
  // Days whose page has played this session: a second arrival shows its final state.
  const [played] = useState(() => new Set<number>());

  useEffect(() => {
    if (!reading) close();
  }, [reading]);

  if (!reading) return <View style={{ flex: 1, backgroundColor: colors.bg.app }} />;
  const { plan, day, session, arrive, readAhead } = reading;

  const summary = planSummary(plan, progress, bookName);
  const finished = summary.status === "finished";
  // The teaser for the day after this one: the current day, once completing this day has moved it on.
  const next = summary.day !== day ? summary.currentDayLabel : null;

  const end = (p: EndSlideProps) => (
    <DayCompleteSlide
      {...p}
      planTitle={plan.title}
      day={day}
      finished={finished}
      next={next}
      onArrive={arrive}
      onDone={close}
      onReadAhead={readAhead}
      played={played.has(day)}
      onPlayed={() => played.add(day)}
      sheet={sheet}
    />
  );

  // A new day is a new feed: remount it rather than swap its chapters in place.
  return (
    <>
      <VerseFeed
        key={day}
        session={{ ...session, end }}
        bottomClearance={spacing.lg}
        headerRightClearance={layout.hitTarget + spacing.sm}
      />
      <Stack.Toolbar placement="right">
        {process.env.EXPO_OS === "ios" ? (
          <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Fermer" onPress={close} />
        ) : (
          <Stack.Toolbar.View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={close}
              style={{ width: layout.hitTarget, height: layout.hitTarget, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: colors.text.primary, fontSize: 24 }}>×</Text>
            </Pressable>
          </Stack.Toolbar.View>
        )}
      </Stack.Toolbar>
    </>
  );
}
