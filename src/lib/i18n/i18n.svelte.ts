/**
 * The app's translation state.
 *
 * Usage in a component:
 *   import { t } from '#lib/i18n/index.ts';
 *   <button>{t('lesson.check')}</button>
 *
 * The `.svelte.ts` file extension lets this module use Svelte runes ($state).
 * Because `t()` reads the current language from $state, every place that calls it
 * re-renders automatically when the language changes, no reload needed.
 */
import type ReferenceFile from '#lang/en.json';
import { daysBetween, localDay } from '#lib/stats/days.ts';
import { readSetting, writeSetting } from '#lib/stores/storage.ts';
import { parseLangPack } from './lang-pack';
import { buildFallbackChain, completeness, resolveLanguage, translate } from './translate';
import type { LangPack, MessageParams, TextDirection } from './types';

/** Every key of the reference pack. A typo in `t('…')` becomes a type error. */
export type MessageKey = keyof (typeof ReferenceFile)['strings'];

/** The pack that defines all keys and is the last fallback. */
export const REFERENCE_LANGUAGE = 'en';

const SETTING = 'language';

/**
 * Built-in language packs: every JSON file in /lang is bundled automatically.
 * To add a language, copy lang/en.json to lang/<code>.json and translate it.
 */
const files = import.meta.glob('/lang/*.json', { eager: true, import: 'default' });

function loadBuiltInPacks(): Map<string, LangPack> {
  const packs = new Map<string, LangPack>();
  for (const [path, raw] of Object.entries(files)) {
    try {
      const pack = parseLangPack(raw, path);
      packs.set(pack.meta.code, pack);
    } catch (error) {
      // A broken pack must never break the app. It is just not offered.
      console.error(error);
    }
  }
  return packs;
}

const packs = loadBuiltInPacks();

function requireReferencePack(): LangPack {
  const pack = packs.get(REFERENCE_LANGUAGE);
  if (!pack) throw new Error(`lang/${REFERENCE_LANGUAGE}.json is missing or invalid.`);
  return pack;
}
const reference = requireReferencePack();

/** Saved choice first, then the device languages, then the reference language. */
function detectLanguage(): string {
  const saved = readSetting(SETTING);
  const device = typeof navigator === 'undefined' ? [] : navigator.languages;
  const preferred = saved ? [saved, ...device] : [...device];
  return resolveLanguage(preferred, [...packs.keys()], REFERENCE_LANGUAGE);
}

const current = $state({ code: detectLanguage() });

const chains = new Map<string, LangPack[]>();
function chainFor(code: string): LangPack[] {
  let chain = chains.get(code);
  if (!chain) {
    chain = buildFallbackChain(code, packs, REFERENCE_LANGUAGE);
    chains.set(code, chain);
  }
  return chain;
}

/** Translates `key` into the current language, filling in `{placeholders}` from `params`. */
export function t(key: MessageKey, params?: MessageParams): string {
  return translate(chainFor(current.code), key, params);
}

export function getLanguage(): string {
  return current.code;
}

export function getDirection(): TextDirection {
  return packs.get(current.code)?.meta.direction ?? 'ltr';
}

export function setLanguage(code: string): void {
  if (!packs.has(code)) return;
  current.code = code;
  writeSetting(SETTING, code);
}

/** Name of a language in the current UI language, e.g. `es` → "Spanisch" (from the browser). */
export function languageName(code: string): string {
  try {
    return new Intl.DisplayNames([current.code], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** File size in the current UI language, e.g. "1,4 MB" or "820 kB". */
export function formatBytes(bytes: number): string {
  const megabytes = bytes >= 1024 * 1024;
  const value = megabytes ? bytes / (1024 * 1024) : Math.max(1, Math.round(bytes / 1024));
  return new Intl.NumberFormat(current.code, {
    style: 'unit',
    unit: megabytes ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: 1
  }).format(value);
}

/** A time from now in the current UI language: "in 20 minutes", "in 5 hours", "tomorrow", "in 3 days". */
export function formatRelative(time: number, now: number = Date.now()): string {
  const format = new Intl.RelativeTimeFormat(current.code, { numeric: 'auto' });
  const minutes = Math.round((time - now) / 60_000);
  if (minutes < 60) return format.format(Math.max(1, minutes), 'minute');
  const days = daysBetween(localDay(new Date(now)), localDay(new Date(time)));
  if (days === 0) return format.format(Math.round(minutes / 60), 'hour');
  return format.format(days, 'day');
}

/** A duration such as "12 min" or "3 h 5 min" in the current UI language. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const unit = (value: number, name: 'hour' | 'minute') =>
    new Intl.NumberFormat(current.code, { style: 'unit', unit: name, unitDisplay: 'short' }).format(value);
  if (hours === 0) return unit(totalMinutes, 'minute');
  const minutes = totalMinutes % 60;
  return minutes === 0 ? unit(hours, 'hour') : `${unit(hours, 'hour')} ${unit(minutes, 'minute')}`;
}

/** A short date such as "3 Mar" / "3. März" in the current UI language. */
export function formatDate(date: Date, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  return new Intl.DateTimeFormat(current.code, options).format(date);
}

/** A whole number in the current UI language, e.g. "1,234" / "1.234". */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(current.code).format(value);
}

export interface LanguageInfo {
  code: string;
  name: string;
  author: string;
  version: string;
  /** Share of the reference keys this pack translates, from 0 to 1. */
  completeness: number;
}

/** All installed language packs, sorted by their native name. */
export function listLanguages(): LanguageInfo[] {
  return [...packs.values()]
    .map((pack) => ({
      code: pack.meta.code,
      name: pack.meta.name,
      author: pack.meta.author,
      version: pack.meta.version,
      completeness: completeness(pack, reference)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
