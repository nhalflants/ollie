import { router, Stack } from "expo-router"
import { Alert, ScrollView, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { PlanArtwork } from "@/components/plan-artwork"
import { PlanTree } from "@/components/plan-tree"
import { ProgressBar } from "@/components/progress-bar"
import { ThemedText } from "@/components/themed-text"
import {
  completedDays,
  currentDay,
  formatPlanLength,
  getPlan,
  planStatus,
  planStore,
  treeStage,
  usePlanStore,
} from "@/domains/plans"
import { layout, radius, spacing, useColors } from "@/theme"

const ARTWORK_HEIGHT = 180
const TREE_SIZE = 58

const close = () => (router.canGoBack() ? router.back() : router.replace("/"))

/** The sheet's native close button, top right (iOS header toolbar). */
function CloseButton() {
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        icon="xmark"
        accessibilityLabel="Fermer"
        onPress={close}
      />
    </Stack.Toolbar>
  )
}

/** The plan sheet, /plan/[id] (spec: docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md). */
export function PlanView({ id }: { id: string }) {
  const colors = useColors()
  const plan = getPlan(id)
  // The entry object is replaced on every change, so this re-renders when the plan moves on.
  const progress = usePlanStore((s) => s.progress[id])

  if (!plan) {
    return (
      <>
        <View style={[styles.missing, { backgroundColor: colors.bg.sheet }]}>
          <ThemedText variant="displayM">Ce plan n’existe plus.</ThemedText>
          <Button title="Retour" variant="secondary" onPress={close} />
        </View>
        <CloseButton />
      </>
    )
  }

  const status = planStatus(plan, progress)
  const daysDone = progress ? completedDays(plan, progress) : 0
  const today =
    status === "active" && progress ? currentDay(plan, progress) : null
  const progressLabel =
    status === "finished"
      ? "Plan terminé"
      : `Jour ${today} sur ${plan.duration}`

  const confirmLeave = () =>
    Alert.alert(
      "Quitter ce plan ?",
      "Ta progression repartira du jour 1 si tu le recommences.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Quitter",
          style: "destructive",
          onPress: () => planStore.leave(plan.id),
        },
      ],
    )

  const confirmRestart = () =>
    Alert.alert("Recommencer depuis le jour 1 ?", undefined, [
      { text: "Annuler", style: "cancel" },
      { text: "Recommencer", onPress: () => planStore.start(plan.id) },
    ])

  // The ScrollView must stay the screen's first child for the native header to track it.
  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.bg.sheet }}
        contentContainerStyle={styles.content}
      >
        <PlanArtwork image={plan.image} height={ARTWORK_HEIGHT} />

        <View style={styles.heading}>
          <ThemedText variant="displayL">{plan.title}</ThemedText>
          <ThemedText color={colors.text.secondary}>{plan.caption}</ThemedText>
          <ThemedText variant="uiCallout" color={colors.text.tertiary}>
            {formatPlanLength(plan)}
          </ThemedText>
        </View>

        {status === "not-started" ? (
          <Button title="Commencer" onPress={() => planStore.start(plan.id)} />
        ) : null}

        {progress && status !== "not-started" ? (
          <View
            style={[styles.progress, { backgroundColor: colors.bg.surface }]}
          >
            <PlanTree stage={treeStage(plan, progress)} size={TREE_SIZE} />
            <View style={styles.progressText}>
              <ThemedText variant="uiTitle">{progressLabel}</ThemedText>
              <ProgressBar
                value={daysDone / plan.duration}
                accessibilityLabel={progressLabel}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          {status === "active" ? (
            <Button
              title="Continuer la lecture"
              onPress={() =>
                router.push({
                  pathname: "/plan/[id]/read",
                  params: { id: plan.id },
                })
              }
            />
          ) : null}
          {status === "active" ? (
            <Button
              title="Quitter ce plan"
              variant="secondary"
              onPress={confirmLeave}
            />
          ) : null}
          {status === "finished" ? (
            <Button
              title="Recommencer"
              variant="secondary"
              onPress={confirmRestart}
            />
          ) : null}
        </View>

        <ThemedText>{plan.description}</ThemedText>
      </ScrollView>
      <CloseButton />
    </>
  )
}

const styles = StyleSheet.create({
  content: {
    padding: layout.screenMargin,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  heading: { gap: spacing.xs },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderCurve: "continuous",
  },
  progressText: { flex: 1, gap: spacing.sm },
  actions: { gap: spacing.md },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    padding: layout.screenMargin,
  },
})
