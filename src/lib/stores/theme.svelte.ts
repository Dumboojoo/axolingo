/**
 * Light / dark mode.
 *
 * The chosen mode is stored; the *effective* theme is written to
 * `<html data-theme="light|dark">`, which src/styles/tokens.css reacts to.
 * The inline script in src/app.html applies the same logic before the first paint.
 */
import { readSetting, writeSetting } from './storage';

export const THEME_MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

// Keep in sync with the inline script in src/app.html.
const SETTING = 'theme';

const darkQuery =
  typeof window === 'undefined' ? undefined : window.matchMedia('(prefers-color-scheme: dark)');

function readMode(): ThemeMode {
  const saved = readSetting(SETTING);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

const theme = $state({ mode: readMode() });

function applyTheme(): void {
  if (typeof document === 'undefined') return;
  const dark = theme.mode === 'dark' || (theme.mode === 'system' && darkQuery?.matches === true);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

// While the mode is "system", follow the operating system live.
darkQuery?.addEventListener('change', applyTheme);

export function getThemeMode(): ThemeMode {
  return theme.mode;
}

export function setThemeMode(mode: ThemeMode): void {
  theme.mode = mode;
  writeSetting(SETTING, mode);
  applyTheme();
}
