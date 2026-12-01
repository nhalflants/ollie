// Whether the feed chrome (top bar, rail, thread, tab bar) is visible.
// Shared between the Read screen and the tabs layout, which hides the native tab bar.
// Not persisted: the chrome is always visible when the app opens.

import { useSyncExternalStore } from "react";

let visible = true;
const listeners = new Set<() => void>();

export const chromeStore = {
  toggle() {
    visible = !visible;
    listeners.forEach((listener) => listener());
  },
  show() {
    if (visible) return;
    visible = true;
    listeners.forEach((listener) => listener());
  },
};

export function useChromeVisible() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => visible,
  );
}
