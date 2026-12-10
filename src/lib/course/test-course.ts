/**
 * Small in-memory courses for unit tests (not used by the app).
 */
import type { Course, Exercise, GrammarItem, Unit, VocabularyItem } from './types.ts';

export interface TestUnit {
  id: string;
  level?: Unit['level'];
  words?: [id: string, target: string, source: string][];
  grammar?: string[];
  /** Lessons as lists of exercises. */
  lessons?: Exercise[][];
}

export function testCourse(
  units: TestUnit[],
  options: { id?: string; language?: string; level?: Course['level'] } = {}
): Course {
  return {
    format_version: 1,
    id: options.id ?? 'test.course',
    name: 'Test',
    version: '1.0.0',
    author: 'Tests',
    source_language: 'de',
    target_language: options.language ?? 'es',
    level: options.level,
    units: units.map(
      (unit): Unit => ({
        id: unit.id,
        title: unit.id,
        level: unit.level,
        folder: unit.id,
        vocabulary: (unit.words ?? []).map(([id, target, source]): VocabularyItem => ({ id, target, source })),
        grammar: (unit.grammar ?? []).map((id): GrammarItem => ({ id, title: id, explanation: id })),
        lessons: (unit.lessons ?? []).map((exercises, index) => ({
          id: `${unit.id}-${index + 1}`,
          title: `Lesson ${index + 1}`,
          file: `${index + 1}`,
          exercises
        }))
      })
    )
  };
}

/** A translate exercise that practises the given items. */
export function teaching(prompt: string, ...teaches: string[]): Exercise {
  return { type: 'translate', prompt, answers: [prompt], teaches };
}
