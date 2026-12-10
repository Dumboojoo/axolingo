import { describe, expect, it } from 'vitest';
import {
  buildFallbackChain,
  completeness,
  interpolate,
  pickPluralForm,
  resolveLanguage,
  translate
} from './translate';
import type { LangPack, Message } from './types';

function pack(code: string, strings: Record<string, Message>): LangPack {
  return {
    meta: { code, name: code, author: '', version: '', format_version: 1, direction: 'ltr' },
    strings: new Map(Object.entries(strings))
  };
}

describe('interpolate', () => {
  it('replaces placeholders', () => {
    expect(interpolate('{count} days left, {name}!', { count: 3, name: 'Ana' })).toBe(
      '3 days left, Ana!'
    );
  });

  it('keeps unknown placeholders visible', () => {
    expect(interpolate('Hello {name}', {})).toBe('Hello {name}');
  });

  it('does not read inherited properties', () => {
    expect(interpolate('{constructor}', {})).toBe('{constructor}');
  });
});

describe('pickPluralForm', () => {
  const days = { one: '{count} day', other: '{count} days' };

  it('uses the language rules', () => {
    expect(pickPluralForm(days, 1, 'en')).toBe('{count} day');
    expect(pickPluralForm(days, 2, 'en')).toBe('{count} days');
    expect(pickPluralForm(days, 0, 'en')).toBe('{count} days');
  });

  it('supports languages with more forms', () => {
    const forms = { one: 'one', few: 'few', many: 'many', other: 'other' };
    expect(pickPluralForm(forms, 1, 'ru')).toBe('one');
    expect(pickPluralForm(forms, 3, 'ru')).toBe('few');
    expect(pickPluralForm(forms, 5, 'ru')).toBe('many');
  });

  it('prefers an explicit zero form for 0', () => {
    expect(pickPluralForm({ zero: 'none', other: 'some' }, 0, 'en')).toBe('none');
  });

  it('falls back to "other" when a form is missing', () => {
    expect(pickPluralForm({ other: 'x' }, 1, 'en')).toBe('x');
  });
});

describe('translate', () => {
  const en = pack('en', {
    'home.start': 'Start',
    'streak.days': { one: '{count} day', other: '{count} days' }
  });
  const de = pack('de', { 'home.start': 'Los geht’s' });

  it('uses the first pack that has the key', () => {
    expect(translate([de, en], 'home.start')).toBe('Los geht’s');
  });

  it('falls back to the next pack', () => {
    expect(translate([de, en], 'streak.days', { count: 2 })).toBe('2 days');
  });

  it('returns the key when nobody has it', () => {
    expect(translate([de, en], 'does.not.exist')).toBe('does.not.exist');
  });

  it('never returns built-in object properties', () => {
    expect(translate([en], 'constructor')).toBe('constructor');
    expect(translate([en], '__proto__')).toBe('__proto__');
  });
});

describe('buildFallbackChain', () => {
  const packs = new Map([
    ['en', pack('en', {})],
    ['pt', pack('pt', {})],
    ['pt-br', pack('pt-br', {})]
  ]);

  it('goes from the regional language to the base language to the reference', () => {
    const codes = buildFallbackChain('pt-br', packs, 'en').map((p) => p.meta.code);
    expect(codes).toEqual(['pt-br', 'pt', 'en']);
  });

  it('does not repeat the reference language', () => {
    const codes = buildFallbackChain('en', packs, 'en').map((p) => p.meta.code);
    expect(codes).toEqual(['en']);
  });
});

describe('resolveLanguage', () => {
  const available = ['en', 'de', 'pt-br'];

  it('matches exactly, ignoring case', () => {
    expect(resolveLanguage(['pt-BR'], available, 'en')).toBe('pt-br');
  });

  it('matches the base language of a regional tag', () => {
    expect(resolveLanguage(['de-AT'], available, 'en')).toBe('de');
  });

  it('uses the first preference that is available', () => {
    expect(resolveLanguage(['fr', 'de'], available, 'en')).toBe('de');
  });

  it('falls back when nothing matches', () => {
    expect(resolveLanguage(['ja'], available, 'en')).toBe('en');
    expect(resolveLanguage([], available, 'en')).toBe('en');
  });
});

describe('completeness', () => {
  it('counts the reference keys a pack translates', () => {
    const reference = pack('en', { a: 'A', b: 'B', c: 'C', d: 'D' });
    const partial = pack('xx', { a: 'a', c: 'c', extra: 'ignored' });
    expect(completeness(partial, reference)).toBe(0.5);
    expect(completeness(reference, reference)).toBe(1);
  });
});
