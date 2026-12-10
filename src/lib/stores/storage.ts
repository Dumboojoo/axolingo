/**
 * Tiny wrapper around localStorage for UI preferences (language, theme).
 *
 * localStorage is synchronous, so these settings are available before the first
 * paint (no flash of the wrong theme or language). Courses and learning progress
 * will live in IndexedDB instead (Phase 2).
 *
 * Every access is guarded: localStorage throws in some private-browsing modes,
 * and in that case settings simply aren't remembered.
 */

const PREFIX = 'axolingo.';

export function readSetting(name: string): string | null {
  try {
    return localStorage.getItem(PREFIX + name);
  } catch {
    return null;
  }
}

export function writeSetting(name: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + name, value);
  } catch {
    // Not persisted; the app keeps working with the in-memory value.
  }
}
