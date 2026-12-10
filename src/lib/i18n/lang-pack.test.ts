import { describe, expect, it } from 'vitest';
import { LangPackError, parseLangPack } from './lang-pack';

function validPack(overrides: { meta?: object; strings?: object } = {}) {
  return {
    meta: { code: 'fr', name: 'Français', format_version: 1, ...overrides.meta },
    strings: { 'lesson.check': 'Vérifier', ...overrides.strings }
  };
}

function errorFor(raw: unknown): LangPackError {
  try {
    parseLangPack(raw, 'fr.json');
  } catch (error) {
    if (error instanceof LangPackError) return error;
    throw error;
  }
  throw new Error('expected parseLangPack to throw');
}

describe('parseLangPack', () => {
  it('accepts a valid pack and fills in defaults', () => {
    const pack = parseLangPack(validPack(), 'fr.json');
    expect(pack.meta).toEqual({
      code: 'fr',
      name: 'Français',
      author: '',
      version: '',
      format_version: 1,
      direction: 'ltr'
    });
    expect(pack.strings.get('lesson.check')).toBe('Vérifier');
  });

  it('normalises the language code to lower case', () => {
    const pack = parseLangPack(validPack({ meta: { code: 'pt-BR' } }), 'pt-BR.json');
    expect(pack.meta.code).toBe('pt-br');
  });

  it('drops unknown fields', () => {
    const pack = parseLangPack({ ...validPack({ meta: { evil: true } }), extra: 1 }, 'fr.json');
    expect(pack.meta).not.toHaveProperty('evil');
    expect(pack).not.toHaveProperty('extra');
  });

  it('accepts plural forms and drops unknown plural categories', () => {
    const pack = parseLangPack(
      validPack({ strings: { 'streak.days': { one: '{count} jour', other: '{count} jours', x: 'no' } } }),
      'fr.json'
    );
    expect(pack.strings.get('streak.days')).toEqual({ one: '{count} jour', other: '{count} jours' });
  });

  it('treats empty strings as "not translated yet"', () => {
    const pack = parseLangPack(validPack({ strings: { 'home.start': '  ' } }), 'fr.json');
    expect(pack.strings.has('home.start')).toBe(false);
  });

  it('supports right-to-left languages', () => {
    const pack = parseLangPack(validPack({ meta: { code: 'ar', direction: 'rtl' } }), 'ar.json');
    expect(pack.meta.direction).toBe('rtl');
  });

  it.each([
    ['not an object', 'hello', '(file)'],
    ['missing meta', { strings: {} }, 'meta'],
    ['missing strings', { meta: validPack().meta }, 'strings'],
    ['newer format', validPack({ meta: { format_version: 2 } }), 'meta.format_version'],
    ['bad code', validPack({ meta: { code: 'français' } }), 'meta.code'],
    ['missing name', validPack({ meta: { name: '' } }), 'meta.name'],
    ['bad direction', validPack({ meta: { direction: 'up' } }), 'meta.direction'],
    ['bad key', validPack({ strings: { 'Lesson Check': 'x' } }), 'strings["Lesson Check"]'],
    ['number message', validPack({ strings: { 'a.b': 42 } }), 'strings["a.b"]'],
    ['plural without other', validPack({ strings: { 'a.b': { one: 'x' } } }), 'strings["a.b"].other'],
    ['too long', validPack({ strings: { 'a.b': 'x'.repeat(2001) } }), 'strings["a.b"]']
  ])('rejects %s', (_name, raw, field) => {
    const error = errorFor(raw);
    expect(error.field).toBe(field);
    expect(error.message).toContain('fr.json');
  });
});
