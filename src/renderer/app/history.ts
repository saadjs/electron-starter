import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  navigation.addEventListener("currententrychange", onChange);

  return () => navigation.removeEventListener("currententrychange", onChange);
}

export function useCanGoBack(): boolean {
  return useSyncExternalStore(subscribe, () => navigation.canGoBack);
}

export function useCanGoForward(): boolean {
  return useSyncExternalStore(subscribe, () => navigation.canGoForward);
}
