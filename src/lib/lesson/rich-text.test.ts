import { describe, expect, it } from 'vitest';
import { parseInline, parseRichText } from './rich-text.ts';

const text = (value: string) => ({ type: 'text', text: value });

describe('parseInline', () => {
  it('parses bold and italic', () => {
    expect(parseInline('a **b** *c*')).toEqual([
      text('a '),
      { type: 'bold', children: [text('b')] },
      text(' '),
      { type: 'italic', children: [text('c')] }
    ]);
  });

  it('allows italic inside bold', () => {
    expect(parseInline('**el *café***')).toEqual([
      { type: 'bold', children: [text('el '), { type: 'italic', children: [text('café')] }] }
    ]);
  });

  it('turns single line breaks into breaks', () => {
    expect(parseInline('a\nb')).toEqual([text('a'), { type: 'break' }, text('b')]);
  });

  it('keeps unmatched markers as text', () => {
    expect(parseInline('2 * 3 = 6')).toEqual([text('2 * 3 = 6')]);
    expect(parseInline('**open')).toEqual([text('**open')]);
    expect(parseInline('**a *b**')).toEqual([{ type: 'bold', children: [text('a *b')] }]);
  });

  it('keeps empty markers as text', () => {
    expect(parseInline('****')).toEqual([text('****')]);
  });

  it('never interprets HTML', () => {
    expect(parseInline('<b>x</b>')).toEqual([text('<b>x</b>')]);
  });
});

describe('parseRichText', () => {
  it('splits paragraphs at empty lines', () => {
    const paragraphs = parseRichText('First **one**.\n\nSecond\nline\r\n\r\n\n  ');
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[1]?.children).toEqual([text('Second'), { type: 'break' }, text('line')]);
  });
});
