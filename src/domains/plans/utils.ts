// Derived plan progress and plan copy (features F16). Plans are self-paced: the current day is the first
// day with an unfinished assignment, never a calendar day, so nothing falls behind.
// Pure functions, so they also run in plain Node: verse keys come from the books domain's pure entry.
// Screens read `planSummary` (where the reader is) and `planFacts` (what the plan is); the rest is for the store
// and the plan-reading session.

import {
  parseChapterRef,
  parseVerseKey,
  passageChapter,
  passageContains,
  passageKey,
  type BookCode,
  type ReadingPassage,
} from "@/domains/books/keys"
import type { GrowthStage } from "@/domains/streak"

import type { PlanProgress, ReadingPlan } from "./types"

/** The part of a plan's stored progress these functions need: assignments done since the start. */
type Done = { done: Record<string, string> }

const isDayDone = (day: ReadingPassage[], progress: Done) =>
  day.every((ref) => passageKey(ref) in progress.done)

/** The 1-based day to read next, or null when every day is done. */
export function currentDay(plan: ReadingPlan, progress: Done): number | null {
  const index = plan.days.findIndex((day) => !isDayDone(day, progress))
  return index === -1 ? null : index + 1
}

/**
 * Arriving on day `day`'s day-complete page (F6): every assignment of that day counts as done, read verse by verse or not.
 * Returns the same object when nothing changes (day out of range, plan finished, day already done), so callers can skip the write.
 */
export function completeDay(
  plan: ReadingPlan,
  entry: PlanProgress,
  day: number,
  now: string,
): PlanProgress {
  const refs = plan.days[day - 1]
  if (!refs || entry.finishedAt) return entry
  const missing = refs.filter((ref) => !(passageKey(ref) in entry.done))
  if (missing.length === 0) return entry

  const done = { ...entry.done }
  for (const ref of missing) done[passageKey(ref)] = now
  const next: PlanProgress = { ...entry, done, updatedAt: now }
  if (currentDay(plan, next) === null) next.finishedAt = now
  return next
}

/**
 * Where a plan day's reading opens: `chapter` is an index into plan.days[day - 1], `verse` a verse id.
 * The plan's own resume point when it is in that day, otherwise the day's first unfinished assignment on its first verse (null).
 */
export function planDayStart(
  plan: ReadingPlan,
  progress: PlanProgress,
  day: number,
): { chapter: number; verse: string | null } {
  const refs = plan.days[day - 1] ?? []
  const resume = progress.resume ? parseVerseKey(progress.resume) : null
  if (resume) {
    const index = refs.findIndex((passage) =>
      passageContains(passage, progress.resume!),
    )
    if (index !== -1) return { chapter: index, verse: resume.id }
  }
  const unfinished = refs.findIndex(
    (ref) => !(passageKey(ref) in progress.done),
  )
  return { chapter: Math.max(0, unfinished), verse: null }
}

/** Where the reader is with a plan. Derived, never stored. */
export type PlanStatus = "not-started" | "active" | "finished"

/**
 * Finished when `finishedAt` is set or every day is done: a content update can shorten a plan
 * the reader had already read to the end, and it must never show "Jour null".
 */
export function planStatus(
  plan: ReadingPlan,
  progress: PlanProgress | undefined,
): PlanStatus {
  if (!progress) return "not-started"
  return progress.finishedAt || currentDay(plan, progress) === null
    ? "finished"
    : "active"
}

/**
 * Active plans (started, not finished), most recently updated first (ties by plan id, so the order is stable).
 * Entries whose plan left the catalogue are skipped.
 */
export function activePlans(
  progress: Record<string, PlanProgress>,
  lookup: (id: string) => ReadingPlan | undefined,
): { plan: ReadingPlan; progress: PlanProgress }[] {
  const active: { plan: ReadingPlan; progress: PlanProgress }[] = []
  for (const [id, entry] of Object.entries(progress)) {
    const plan = lookup(id)
    if (plan && planStatus(plan, entry) === "active")
      active.push({ plan, progress: entry })
  }
  return active.sort(
    (a, b) =>
      b.progress.updatedAt.localeCompare(a.progress.updatedAt) ||
      (a.plan.id < b.plan.id ? -1 : a.plan.id > b.plan.id ? 1 : 0),
  )
}

/** Where the reader is with a plan, ready to show (plan card, plan sheet, day-complete page). */
export type PlanSummary = {
  status: PlanStatus
  /** The current day; null unless the plan is active. */
  day: number | null
  /** Days whose chapters are all done. Reading ahead counts. */
  daysDone: number
  /** daysDone / duration, for the progress bar. */
  fraction: number
  /** The plan's Oliva; null before the plan starts. A sprout once a day is done, grown only once it is finished. */
  stage: GrowthStage | null
  /** « Jour 5 sur 21 », « Plan terminé », or null before the plan starts. */
  dayLabel: string | null
  /** « Aujourd’hui : Jean 3 · 5 min », the current day's first unfinished assignment; null unless active. */
  todayLabel: string | null
  /** « Jour 6 : Jean 5, Jean 6 », the current day's chapters; null unless active. */
  currentDayLabel: string | null
}

/** `bookName` gives a book's name in the version being read (useBookName). */
export function planSummary(
  plan: ReadingPlan,
  progress: PlanProgress | undefined,
  bookName: (code: BookCode) => string,
): PlanSummary {
  const status = planStatus(plan, progress)
  const daysDone = progress
    ? plan.days.filter((d) => isDayDone(d, progress)).length
    : 0
  const day =
    status === "active" && progress ? currentDay(plan, progress) : null
  const chapters = (refs: ReadingPassage[]) =>
    refs
      .map((passage) => {
        const ref = parseChapterRef(passageChapter(passage))!
        const bounds =
          typeof passage === "string"
            ? ""
            : `:${passage.from}${passage.from === passage.to ? "" : `–${passage.to}`}`
        return `${bookName(ref.book)} ${ref.chapter}${bounds}`
      })
      .join(", ")
  const next =
    day !== null && progress
      ? plan.days[day - 1].find((ref) => !(passageKey(ref) in progress.done))
      : undefined
  // A seed until the first day is done, then sprout, seedling and Oliva over thirds of the plan; grown only once finished.
  const growing: GrowthStage =
    daysDone === 0
      ? 1
      : ((2 +
          Math.min(
            2,
            Math.floor((daysDone / plan.duration) * 3),
          )) as GrowthStage)

  return {
    status,
    day,
    daysDone,
    fraction: daysDone / plan.duration,
    stage:
      status === "not-started" ? null : status === "finished" ? 5 : growing,
    dayLabel:
      status === "finished"
        ? "Plan terminé"
        : day !== null
          ? `Jour ${day} sur ${plan.duration}`
          : null,
    todayLabel: next ? `Aujourd’hui : ${chapters([next])}` : null,
    currentDayLabel:
      day !== null ? `Jour ${day} : ${chapters(plan.days[day - 1])}` : null,
  }
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

/** What a plan is, whether or not it is started: its length and daily reading (shelf card, plan sheet). */
export function planFacts(plan: ReadingPlan) {
  const duration = plural(plan.duration, "jour", "jours")
  const commitment = `${plan.commitment} min par jour`
  return {
    /** « 21 jours » */
    duration,
    /** « 5 min par jour » */
    commitment,
    /** « 21 jours · 5 min par jour » */
    length: `${duration} · ${commitment}`,
    /** « Commencer par Jean, 21 jours, 5 minutes par jour », for VoiceOver. */
    accessibilityLabel: `${plan.title}, ${duration}, ${plural(plan.commitment, "minute", "minutes")} par jour`,
  }
}
