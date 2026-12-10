import { describe, expect, it } from 'vitest';
import type { Course } from '#lib/course/types.ts';
import { specialCharacters } from './characters.ts';

const course = {
  target_language: 'es',
  units: [
    {
      vocabulary: [{ id: 'a', target: 'el Año', source: 'das Jahr' }],
      lessons: [
        {
          exercises: [
            { type: 'translate', prompt: 'Wie geht es dir?', answers: ['¿Cómo estás?'] },
            { type: 'choice', prompt: 'Grüß dich', options: ['¡Hola!', 'Ölung'], answer: '¡Hola!' },
            { type: 'word_bank', prompt: 'x', tiles: ['Sí'], answer: 'Sí' }
          ]
        }
      ]
    }
  ]
} as unknown as Course;

describe('specialCharacters', () => {
  it('collects lower-case special letters from words and answers', () => {
    expect(specialCharacters(course)).toEqual(['á', 'í', 'ñ', 'ó', '¿']);
  });

  it('ignores prompts and choice options (they are not typed)', () => {
    expect(specialCharacters(course)).not.toContain('ö');
    expect(specialCharacters(course)).not.toContain('¡');
  });
});
