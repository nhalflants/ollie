// React Query for React Native: one client for the app, refetch when the app returns to the foreground
// (AppState → focusManager) and when the connection comes back (expo-network → onlineManager).
// Nothing is persisted: the cache lives in memory while the app runs.

import { focusManager, onlineManager, QueryCache, QueryClient } from "@tanstack/react-query";
import { addNetworkStateListener } from "expo-network";
import { useEffect } from "react";
import { AppState, Platform, type AppStateStatus } from "react-native";

import { reportError } from "./report-error";

export const queryClient = new QueryClient({
  // Called once a query has failed for good (after its retries).
  queryCache: new QueryCache({ onError: (error, query) => reportError(`query ${query.queryKey.join("/")}`, error) }),
});

// Expo Router also imports this module while rendering web routes in Node, where expo-network cannot observe window.
if (Platform.OS !== "web" || typeof window !== "undefined") {
  onlineManager.setEventListener((setOnline) => {
    const subscription = addNetworkStateListener((state) => setOnline(state.isConnected !== false));
    return () => subscription.remove();
  });
}

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== "web") focusManager.setFocused(status === "active");
}

/** Call once in the root layout: refetches stale queries when the app comes back to the foreground. */
export function useQueryFocusAndOnline(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", onAppStateChange);
    return () => subscription.remove();
  }, []);
}
