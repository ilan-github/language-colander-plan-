import type { WritingFocus } from "../../api";

const PREFIX = "writing-focus:";

interface Saved {
  focus: WritingFocus;
  savedAt: number;
}

// The most important mistake from a writing check is kept in this browser, so the review
// lesson can bring it back. A check with no mistakes clears it.
export function saveFocus(lessonId: string, focus: WritingFocus | null): void {
  try {
    if (focus) {
      const saved: Saved = { focus, savedAt: Date.now() };
      window.localStorage.setItem(PREFIX + lessonId, JSON.stringify(saved));
    } else {
      window.localStorage.removeItem(PREFIX + lessonId);
    }
  } catch {
    // Storage can be unavailable; the review page then shows its fallback.
  }
}

export function loadLatestFocus(): WritingFocus | null {
  let latest: Saved | null = null;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const saved = JSON.parse(window.localStorage.getItem(key) ?? "null") as Saved | null;
      const f = saved?.focus;
      if (f && f.wrong && f.right && f.why && (!latest || saved.savedAt > latest.savedAt)) latest = saved;
    }
  } catch {
    return null;
  }
  return latest?.focus ?? null;
}
