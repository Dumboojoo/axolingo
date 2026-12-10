/**
 * Checks the language packs shipped in /lang.
 * Built-in packs must be complete; community packs (later) may be partial.
 */
import { describe, expect, it } from 'vitest';
import { parseLangPack } from './lang-pack';
import type { Message } from './types';

const files = import.meta.glob('/lang/*.json', { eager: true, import: 'default' });
const packs = Object.entries(files).map(([path, raw]) => ({ path, pack: parseLangPack(raw, path) }));
const reference = packs.find(({ pack }) => pack.meta.code === 'en')?.pack;

/** All placeholder names used in a message, e.g. ["count"]. */
function placeholders(message: Message): string[] {
  const texts = typeof message === 'string' ? [message] : Object.values(message);
  const names = texts.flatMap((text) => Array.from(text.matchAll(/\{(\w+)\}/g), (m) => m[1] ?? ''));
  return [...new Set(names)].sort();
}

describe('built-in language packs', () => {
  it('include the English reference pack', () => {
    expect(reference).toBeDefined();
  });

  it.each(packs)('$path: file name matches meta.code', ({ path, pack }) => {
    expect(path).toBe(`/lang/${pack.meta.code}.json`);
  });

  it.each(packs)('$path: has exactly the keys of en.json', ({ pack }) => {
    const keys = [...pack.strings.keys()].sort();
    expect(keys).toEqual([...reference!.strings.keys()].sort());
  });

  it.each(packs)('$path: uses the same placeholders as en.json', ({ pack }) => {
    for (const [key, message] of reference!.strings) {
      const translated = pack.strings.get(key);
      if (translated === undefined) continue;
      expect(placeholders(translated), key).toEqual(placeholders(message));
    }
  });
});
