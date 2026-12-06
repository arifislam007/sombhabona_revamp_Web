"use client";

import { useSyncExternalStore } from "react";

// The `victory` class is set on <html> by the head script before React loads (lib/occasion.ts) and
// never changes afterwards, so there is nothing to subscribe to. The server snapshot is `false`;
// React re-renders with the real value right after hydration, without a mismatch.
const subscribe = () => () => {};
const getSnapshot = () => document.documentElement.classList.contains("victory");
const getServerSnapshot = () => false;

export function useVictoryTheme(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
