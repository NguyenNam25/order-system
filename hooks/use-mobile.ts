import * as React from "react";

// Use the Tailwind lg width for the sidebar's compact mode.
const QUERY = "(width < 64rem)";

function subscribe(callback: () => void) {
  const mql = window.matchMedia(QUERY);

  mql.addEventListener("change", callback);

  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia(QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}
