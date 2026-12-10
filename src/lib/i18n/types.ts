/** CLDR plural categories, as returned by `Intl.PluralRules#select()`. */
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * A message with plural forms, e.g. `{ "one": "{count} day", "other": "{count} days" }`.
 * `other` is required because it is the form every language falls back to.
 */
export type PluralForms = Partial<Record<PluralCategory, string>> & { other: string };

/** One entry of a language pack: plain text or plural forms. */
export type Message = string | PluralForms;

/** Values that replace `{placeholders}` in a message. */
export type MessageParams = Record<string, string | number>;

export type TextDirection = 'ltr' | 'rtl';

/** The `meta` block of a language pack file. Field names mirror the JSON file format. */
export interface LangPackMeta {
  /** Language code (BCP 47) in lower case, e.g. `de` or `pt-br`. */
  code: string;
  /** Native name of the language, e.g. `Deutsch`. */
  name: string;
  author: string;
  version: string;
  format_version: number;
  direction: TextDirection;
}

/**
 * A validated language pack.
 * Strings live in a `Map`, so keys such as `__proto__` or `constructor` can never
 * collide with built-in object properties.
 */
export interface LangPack {
  meta: LangPackMeta;
  strings: ReadonlyMap<string, Message>;
}
