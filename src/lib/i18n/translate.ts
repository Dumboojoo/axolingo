/**
 * Pure translation helpers. Nothing in here touches the browser or Svelte state,
 * which keeps it easy to unit test.
 */
import type { LangPack, MessageParams, PluralForms } from './types';

/** Matches placeholders such as `{count}` or `{author}`. */
const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Replaces `{placeholders}` with values from `params`.
 * Unknown placeholders stay as they are, so a missing value is easy to spot in the UI.
 * The result is plain text: Svelte escapes it when rendering, so nothing can inject HTML.
 */
export function interpolate(template: string, params: MessageParams = {}): string {
  return template.replace(PLACEHOLDER, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder
  );
}

const pluralRulesCache = new Map<string, Intl.PluralRules>();

function pluralRulesFor(locale: string): Intl.PluralRules {
  let rules = pluralRulesCache.get(locale);
  if (!rules) {
    try {
      rules = new Intl.PluralRules(locale);
    } catch {
      // The browser doesn't know this locale; English rules are a safe default.
      rules = new Intl.PluralRules('en');
    }
    pluralRulesCache.set(locale, rules);
  }
  return rules;
}

/**
 * Picks the right plural form for `count` using the language's own rules
 * (e.g. Russian has one/few/many/other, Japanese only other).
 * An explicit `zero` form is always used for 0, even in languages that don't have one.
 */
export function pickPluralForm(forms: PluralForms, count: number, locale: string): string {
  if (count === 0 && forms.zero !== undefined) return forms.zero;
  return forms[pluralRulesFor(locale).select(count)] ?? forms.other;
}

/**
 * Looks up `key` in each pack of `chain` in order and returns the first hit.
 * If no pack has the key, the key itself is returned, so the UI never shows an empty label.
 */
export function translate(chain: readonly LangPack[], key: string, params?: MessageParams): string {
  for (const pack of chain) {
    const message = pack.strings.get(key);
    if (message === undefined) continue;

    const template =
      typeof message === 'string'
        ? message
        : pickPluralForm(message, Number(params?.count ?? 0), pack.meta.code);
    return interpolate(template, params);
  }
  return key;
}

/**
 * Builds the lookup order for a language: the language itself, its base language
 * (`pt-br` → `pt`) and finally the reference language. Missing packs are skipped.
 */
export function buildFallbackChain(
  code: string,
  packs: ReadonlyMap<string, LangPack>,
  referenceCode: string
): LangPack[] {
  const baseCode = code.split('-')[0] ?? code;
  const chain: LangPack[] = [];
  for (const candidate of new Set([code, baseCode, referenceCode])) {
    const pack = packs.get(candidate);
    if (pack) chain.push(pack);
  }
  return chain;
}

/**
 * Chooses the best available language for a list of preferred language tags
 * (e.g. the saved setting followed by `navigator.languages`).
 * `de-AT` matches `de` when there is no dedicated `de-at` pack.
 */
export function resolveLanguage(
  preferred: readonly string[],
  available: readonly string[],
  fallback: string
): string {
  const availableCodes = new Set(available);
  for (const tag of preferred) {
    const code = tag.toLowerCase();
    if (availableCodes.has(code)) return code;
    const baseCode = code.split('-')[0];
    if (baseCode && availableCodes.has(baseCode)) return baseCode;
  }
  return fallback;
}

/** Share of the reference pack's keys that `pack` translates, from 0 to 1. */
export function completeness(pack: LangPack, reference: LangPack): number {
  if (reference.strings.size === 0) return 1;
  let translated = 0;
  for (const key of reference.strings.keys()) {
    if (pack.strings.has(key)) translated++;
  }
  return translated / reference.strings.size;
}
