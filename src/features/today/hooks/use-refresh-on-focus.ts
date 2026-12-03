// Runs `onFocus` each time the screen gains focus again (React Query's React Native "refresh on screen focus"
// pattern). The first focus is skipped: useFocusEffect also fires on mount, when queries fetch anyway.

import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

export function useRefreshOnFocus(onFocus: () => void): void {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      onFocus();
    }, [onFocus]),
  );
}
