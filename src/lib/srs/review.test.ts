import { describe, expect, it } from 'vitest';
import { teaching, testCourse } from '#lib/course/test-course.ts';
import type { ItemState } from '#lib/db/database.ts';
import { dueStates, reviewExercises, reviewSummary } from './review.ts';
import type { MemoryCard } from './scheduler.ts';

const course = testCourse([
  {
    id: 'one',
    words: [
      ['hola', 'hola', 'hallo'],
      ['adios', 'adiós', 'tschüss'],
      ['gracias', 'gracias', 'danke']
    ],
    grammar: ['punctuation'],
    lessons: [
      [teaching('a', 'hola'), teaching('b', 'hola', 'punctuation'), teaching('c', 'adios')],
      [teaching('d', 'gracias'), teaching('e', 'adios', 'gracias')]
    ]
  }
]);

function state(itemId: string, due: number, courseId = course.id): ItemState {
  return { courseId, itemId, due, card: {} as MemoryCard, right: 1, wrong: 0, firstSeenAt: 0 };
}

const prompts = (exercises: { type: string }[]) =>
  exercises.map((exercise) => (exercise.type === 'translate' && 'prompt' in exercise ? exercise.prompt : '?')).sort();

describe('due items', () => {
  const states = [state('hola', 300), state('adios', 100), state('gracias', 900), state('removed', 50), state('hola', 1, 'other')];

  it('lists due items of the course, most overdue first, ignoring removed items', () => {
    expect(dueStates(states, course, 500).map((s) => s.itemId)).toEqual(['adios', 'hola']);
  });

  it('summarises learned, due and the next due time', () => {
    expect(reviewSummary(states, course, 500)).toEqual({ learned: 3, due: 2, nextDue: undefined });
    expect(reviewSummary(states, course, 50)).toEqual({ learned: 3, due: 0, nextDue: 100 });
    expect(reviewSummary([], course, 50)).toEqual({ learned: 0, due: 0, nextDue: undefined });
  });
});

describe('review exercises', () => {
  it('covers every due item, preferring exercises that practise several due items', () => {
    const exercises = reviewExercises(course, ['adios', 'gracias', 'hola', 'punctuation'], 15, () => 0.3);
    // "e" covers adios and gracias, "b" covers hola and punctuation.
    expect(prompts(exercises)).toEqual(['b', 'e']);
  });

  it('picks one exercise per item when nothing overlaps', () => {
    const exercises = reviewExercises(course, ['hola'], 15, () => 0.5);
    expect(exercises).toHaveLength(1);
    expect(exercises[0]!.teaches).toContain('hola');
  });

  it('respects the limit and skips items no exercise practises', () => {
    expect(reviewExercises(course, ['adios', 'hola', 'gracias'], 1)).toHaveLength(1);
    expect(reviewExercises(course, ['unknown'])).toEqual([]);
  });
});
