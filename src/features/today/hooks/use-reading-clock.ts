import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

/** Refreshes the civil reading day at 05:00 and after returning from another screen. */
export function useReadingClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => { setNow(new Date()); }, []));
  useEffect(() => {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (now.getHours() >= 5 ? 1 : 0), 5);
    const timer = setTimeout(() => setNow(new Date()), Math.max(1000, next.getTime() - Date.now() + 100));
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}
