import type { HomeContent } from "../../types/api";

// The last home page content this browser saw. Returning visitors get the page instantly from
// it while fresh content loads in the background; prices and stock are always re-checked by the
// server at checkout, so a few seconds of stale data on screen is harmless.
const KEY = "as-home-content-v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function readHomeCache(): HomeContent | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as { at: number; data: HomeContent };
    if (!saved?.data || Date.now() - saved.at > MAX_AGE_MS) return undefined;
    return saved.data;
  } catch {
    return undefined;
  }
}

export function writeHomeCache(data: HomeContent) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Storage full or blocked (private mode): the page still works, just without the shortcut.
  }
}
