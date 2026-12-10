import { describe, expect, it } from 'vitest';
import { allowedTypos, checkTypedAnswer, editDistance, normalize, sameText, stripAccents } from './answer-check.ts';

describe('normalize', () => {
  it('ignores case, punctuation and extra spaces', () => {
    expect(normalize('  ¡Buenos   días,  Señora! ')).toBe('buenos días señora');
    expect(normalize('¿Qué tal?')).toBe('qué tal');
  });

  it('keeps accents and letters of every script', () => {
    expect(normalize('Ñandú')).toBe('ñandú');
    expect(normalize('Привет!')).toBe('привет');
  });

  it('treats composed and decomposed accents the same', () => {
    expect(normalize('café')).toBe(normalize('café'));
  });
});

describe('stripAccents', () => {
  it('removes diacritics', () => {
    expect(stripAccents('¿Cómo estás? Año, pingüino')).toBe('¿Como estas? Ano, pinguino');
  });
});

describe('editDistance', () => {
  it('counts insertions, deletions and substitutions', () => {
    expect(editDistance('hola', 'hola')).toBe(0);
    expect(editDistance('hola', 'hol')).toBe(1);
    expect(editDistance('hola', 'holaa')).toBe(1);
    expect(editDistance('hola', 'hela')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
  });

  it('counts swapped neighbours as one typo', () => {
    expect(editDistance('gracias', 'garcias')).toBe(1);
  });
});

describe('allowedTypos', () => {
  it('allows none in short words, more in longer ones', () => {
    expect(allowedTypos('un')).toBe(0);
    expect(allowedTypos('una')).toBe(0);
    expect(allowedTypos('hola')).toBe(1);
    expect(allowedTypos('manzana')).toBe(1);
    expect(allowedTypos('restaurante')).toBe(2);
  });
});

describe('checkTypedAnswer', () => {
  const answers = ['¡Buenos días!', 'Buen día'];

  it('accepts answers without case, punctuation or extra spaces', () => {
    expect(checkTypedAnswer('buenos dias', ['¡Buenos días!']).verdict).not.toBe('wrong');
    expect(checkTypedAnswer('  BUENOS   DÍAS ', answers)).toEqual({ verdict: 'correct', solution: '¡Buenos días!' });
  });

  it('accepts any of several answers', () => {
    expect(checkTypedAnswer('buen día', answers)).toEqual({ verdict: 'correct', solution: 'Buen día' });
  });

  it('marks missing accents as almost right', () => {
    expect(checkTypedAnswer('buenos dias', answers)).toEqual({ verdict: 'accent', solution: '¡Buenos días!' });
    expect(checkTypedAnswer('Como estas', ['¿Cómo estás?']).verdict).toBe('accent');
  });

  it('marks small typos as almost right', () => {
    expect(checkTypedAnswer('buenso días', answers)).toEqual({ verdict: 'typo', solution: '¡Buenos días!' });
    expect(checkTypedAnswer('Quiero un cafe, por fabor', ['Quiero un café, por favor.']).verdict).toBe('typo');
  });

  it('does not accept a different short word as a typo', () => {
    expect(checkTypedAnswer('quiero una café', ['Quiero un café.']).verdict).toBe('wrong');
    expect(checkTypedAnswer('el agua', ['la agua']).verdict).toBe('wrong');
  });

  it('rejects missing or extra words and empty input', () => {
    expect(checkTypedAnswer('buenos', answers).verdict).toBe('wrong');
    expect(checkTypedAnswer('buenos días señor', answers).verdict).toBe('wrong');
    expect(checkTypedAnswer('   ', answers).verdict).toBe('wrong');
    expect(checkTypedAnswer('¡!', answers).verdict).toBe('wrong');
  });

  it('rejects too many typos', () => {
    expect(checkTypedAnswer('bxenso dais', answers).verdict).toBe('wrong');
  });

  it('prefers the best verdict over the first answer', () => {
    expect(checkTypedAnswer('buen día', ['Buenos días', 'Buen día'])).toEqual({ verdict: 'correct', solution: 'Buen día' });
  });

  it('shows the first answer as the solution when wrong', () => {
    expect(checkTypedAnswer('adiós', answers)).toEqual({ verdict: 'wrong', solution: '¡Buenos días!' });
  });
});

describe('sameText', () => {
  it('ignores case and punctuation only', () => {
    expect(sameText('la cuenta por favor', 'La cuenta, por favor.')).toBe(true);
    expect(sameText('la cuenta por favor', 'La cuenta, por favor, gracias.')).toBe(false);
  });
});
