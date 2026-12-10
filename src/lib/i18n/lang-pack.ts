/**
 * Validates language pack files (lang/*.json).
 *
 * Language packs can come from strangers on the internet (see docs in Phase 7),
 * so nothing from the file is trusted: every field is type-checked, lengths are
 * limited and unknown fields are dropped.
 */
import type { LangPack, LangPackMeta, Message, PluralCategory, PluralForms } from './types';

/** The language pack format this version of Axolingo understands. */
export const LANG_FORMAT_VERSION = 1;

const LIMITS = {
  code: 16,
  name: 64,
  author: 64,
  version: 32,
  key: 128,
  message: 2000,
  entries: 5000
} as const;

/** `de`, `pt-br`, `zh-hant` … (stored in lower case). */
const CODE_PATTERN = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/;
/** Lower-case words separated by dots, e.g. `lesson.check` or `home.empty.title`. */
const KEY_PATTERN = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/;
const PLURAL_CATEGORIES: readonly PluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other'];

/** Thrown for a malformed language pack. `field` points at the broken part, e.g. `meta.code`. */
export class LangPackError extends Error {
  readonly source: string;
  readonly field: string;

  constructor(source: string, field: string, reason: string) {
    super(`${source}: ${field} ${reason}`);
    this.name = 'LangPackError';
    this.source = source;
    this.field = field;
  }
}

type ErrorFactory = (field: string, reason: string) => LangPackError;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, field: string, maxLength: number, error: ErrorFactory): string {
  if (typeof value !== 'string') throw error(field, 'must be text');
  const text = value.trim();
  if (text === '') throw error(field, 'must not be empty');
  if (text.length > maxLength) throw error(field, `must be at most ${maxLength} characters`);
  return text;
}

function readOptionalText(
  value: unknown,
  field: string,
  maxLength: number,
  error: ErrorFactory
): string {
  return value === undefined ? '' : readText(value, field, maxLength, error);
}

function parseMeta(meta: Record<string, unknown>, error: ErrorFactory): LangPackMeta {
  if (meta.format_version !== LANG_FORMAT_VERSION) {
    throw error(
      'meta.format_version',
      `must be ${LANG_FORMAT_VERSION} (this pack may be made for a newer Axolingo)`
    );
  }

  const code = readText(meta.code, 'meta.code', LIMITS.code, error).toLowerCase();
  if (!CODE_PATTERN.test(code)) {
    throw error('meta.code', 'must be a language code such as "de" or "pt-BR"');
  }

  const direction = meta.direction ?? 'ltr';
  if (direction !== 'ltr' && direction !== 'rtl') {
    throw error('meta.direction', 'must be "ltr" or "rtl"');
  }

  return {
    code,
    name: readText(meta.name, 'meta.name', LIMITS.name, error),
    author: readOptionalText(meta.author, 'meta.author', LIMITS.author, error),
    version: readOptionalText(meta.version, 'meta.version', LIMITS.version, error),
    format_version: LANG_FORMAT_VERSION,
    direction
  };
}

function checkMessageLength(text: string, field: string, error: ErrorFactory): string {
  if (text.length > LIMITS.message) {
    throw error(field, `must be at most ${LIMITS.message} characters`);
  }
  return text;
}

/** Returns the parsed message, or `undefined` for an empty string (treated as "not translated yet"). */
function parseMessage(value: unknown, field: string, error: ErrorFactory): Message | undefined {
  if (typeof value === 'string') {
    return value.trim() === '' ? undefined : checkMessageLength(value, field, error);
  }
  if (!isRecord(value)) throw error(field, 'must be text or an object with plural forms');

  const forms: Partial<Record<PluralCategory, string>> = {};
  for (const category of PLURAL_CATEGORIES) {
    const form = value[category];
    if (form === undefined) continue;
    if (typeof form !== 'string') throw error(`${field}.${category}`, 'must be text');
    forms[category] = checkMessageLength(form, `${field}.${category}`, error);
  }
  if (forms.other === undefined) throw error(`${field}.other`, 'is required for plural forms');
  return forms as PluralForms;
}

/**
 * Turns the raw content of a language pack file into a validated `LangPack`.
 * @param raw    The parsed JSON.
 * @param source Where the data came from (file name or URL), used in error messages.
 * @throws {LangPackError} If anything is malformed.
 */
export function parseLangPack(raw: unknown, source: string): LangPack {
  const error: ErrorFactory = (field, reason) => new LangPackError(source, field, reason);

  if (!isRecord(raw)) throw error('(file)', 'must be an object with "meta" and "strings"');
  if (!isRecord(raw.meta)) throw error('meta', 'is missing or not an object');
  if (!isRecord(raw.strings)) throw error('strings', 'is missing or not an object');

  const meta = parseMeta(raw.meta, error);

  const entries = Object.entries(raw.strings);
  if (entries.length > LIMITS.entries) {
    throw error('strings', `must have at most ${LIMITS.entries} entries`);
  }

  const strings = new Map<string, Message>();
  for (const [key, value] of entries) {
    const field = `strings["${key.slice(0, LIMITS.key)}"]`;
    if (key.length > LIMITS.key || !KEY_PATTERN.test(key)) {
      throw error(field, 'is not a valid key (use lower-case words separated by dots)');
    }
    const message = parseMessage(value, field, error);
    if (message !== undefined) strings.set(key, message);
  }

  return { meta, strings };
}
