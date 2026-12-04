import { parseVerseKey } from "@/domains/books/keys";

export const STREAK_STORAGE_KEY = "oliva.streak.v1";
export const VERSES_PER_DAY = 5;
export type StreakState = { days: Record<string, string[]> };
export type StreakStorage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Local calendar date fixed at the encounter. */
export function readingDayKey(at: Date): string {
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
}

/** Calendar arithmetic in UTC avoids DST changes between adjacent civil dates. */
export function shiftDay(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const at = new Date(Date.UTC(year, month - 1, day + days));
  return `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, "0")}-${String(at.getUTCDate()).padStart(2, "0")}`;
}

export function weekKeys(today: string): string[] {
  const [year, month, day] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const monday = shiftDay(today, -(weekday + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => shiftDay(monday, index));
}

/**
 * A growing Oliva's stage: 1 seed · 2 sprout · 3 seedling · 4 Oliva · 5 grown. Shared by every Oliva:
 * the reader's own (total reading days, below) and each reading plan's (planSummary).
 */
export type GrowthStage = 1 | 2 | 3 | 4 | 5;

/** The reader's Oliva, from total qualified reading days (design-system §5.1). It never moves backward. */
export function growthStage(totalDays: number): GrowthStage {
  return totalDays >= 100 ? 5 : totalDays >= 30 ? 4 : totalDays >= 7 ? 3 : totalDays >= 1 ? 2 : 1;
}

export type StreakSummary = {
  today: string;
  todayCount: number;
  currentRun: number;
  bestRun: number;
  totalDays: number;
  qualifiedDays: ReadonlySet<string>;
  week: string[];
};

export function summarizeStreak(state: StreakState, at: Date): StreakSummary {
  const today = readingDayKey(at);
  const qualified = Object.keys(state.days).filter((key) => state.days[key].length >= VERSES_PER_DAY).sort();
  const qualifiedDays = new Set(qualified);
  let end = qualifiedDays.has(today) ? today : shiftDay(today, -1);
  let currentRun = 0;
  while (qualifiedDays.has(end)) {
    currentRun++;
    end = shiftDay(end, -1);
  }
  let bestRun = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of qualified) {
    run = previous && shiftDay(previous, 1) === key ? run + 1 : 1;
    bestRun = Math.max(bestRun, run);
    previous = key;
  }
  return {
    today,
    todayCount: Math.min(VERSES_PER_DAY, state.days[today]?.length ?? 0),
    currentRun,
    bestRun,
    totalDays: qualified.length,
    qualifiedDays,
    week: weekKeys(today),
  };
}

function load(storage: StreakStorage): StreakState {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STREAK_STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object" || !("days" in parsed)) return { days: {} };
    const raw = parsed.days;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { days: {} };
    const days: Record<string, string[]> = {};
    for (const [day, keys] of Object.entries(raw)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(keys)) continue;
      days[day] = [...new Set(keys.filter((key): key is string => typeof key === "string" && !!parseVerseKey(key)))].slice(0, VERSES_PER_DAY);
    }
    return { days };
  } catch {
    return { days: {} };
  }
}

/** One store for both reader feeds. It keeps at most five verse keys for each civil reading day. */
export function createStreakProgress(storage: StreakStorage) {
  let state = load(storage);
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    recordEncounter(key: string, at = new Date()) {
      if (!parseVerseKey(key)) return;
      const day = readingDayKey(at);
      const before = state.days[day] ?? [];
      if (before.length >= VERSES_PER_DAY || before.includes(key)) return;
      state = { days: { ...state.days, [day]: [...before, key] } };
      storage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state));
      listeners.forEach((listener) => listener());
    },
  };
}
