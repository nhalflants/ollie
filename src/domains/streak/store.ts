import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

import { createStreakProgress } from "./progress";

const storage = typeof localStorage === "undefined"
  ? { getItem: () => null, setItem: () => {} }
  : localStorage;
export const streakStore = createStreakProgress(storage);

export function useStreakState() {
  return useSyncExternalStore(streakStore.subscribe, streakStore.get);
}
