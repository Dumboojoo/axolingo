import { describe, expect, it } from 'vitest';
import type { Exercise } from '#lib/course/types.ts';
import { LessonSession, checkpointExercises, shuffle } from './session.svelte.ts';

const exercise = (prompt: string): Exercise => ({ type: 'translate', prompt, answers: ['x'] });
const lesson = [exercise('a'), exercise('b'), exercise('c')];

/** Plays a session; `results` gives the verdict for each step in order. */
function play(session: LessonSession, results: ('correct' | 'wrong' | 'skip')[]): string[] {
  const order: string[] = [];
  for (const result of results) {
    const item = session.current;
    if (!item || item.exercise.type !== 'translate') throw new Error('unexpected end');
    order.push(item.exercise.prompt + (item.attempt > 0 ? `#${item.attempt}` : ''));
    if (result === 'skip') {
      session.skip();
    } else {
      session.answer({ verdict: result });
      session.next();
    }
  }
  return order;
}

describe('LessonSession', () => {
  it('grades each practised item once, by its worst first try', () => {
    const teach = (prompt: string, teaches: string[]): Exercise => ({ type: 'translate', prompt, answers: ['x'], teaches });
    const session = new LessonSession([
      teach('a', ['hola', 'ser']),
      teach('b', ['hola']),
      teach('c', ['adios']),
      teach('d', ['gracias']),
      teach('e', ['agua'])
    ]);
    session.answer({ verdict: 'correct' }); // a: hola, ser good
    session.next();
    session.answer({ verdict: 'typo' }); // b: hola hard
    session.next();
    session.answer({ verdict: 'wrong' }); // c: adios again…
    session.next();
    session.skip(); // d: skipped, no grade
    session.answer({ verdict: 'correct' }); // e: agua good
    session.next();
    session.answer({ verdict: 'correct' }); // c again: right now, but stays "again"
    session.next();
    expect(session.finished).toBe(true);
    expect(Object.fromEntries(session.grades)).toEqual({ hola: 'hard', ser: 'good', adios: 'again', agua: 'good' });
  });

  it('plays exercises in order and finishes', () => {
    const session = new LessonSession(lesson);
    expect(play(session, ['correct', 'correct', 'correct'])).toEqual(['a', 'b', 'c']);
    expect(session.finished).toBe(true);
    expect(session.progress).toBe(1);
    expect(session.stats).toEqual({ exercises: 3, firstTry: 3, mistakes: 0, skipped: 0, accuracy: 1, bestCombo: 3, combos: 0 });
  });

  it('repeats mistakes at the end until they are right', () => {
    const session = new LessonSession(lesson);
    const order = play(session, ['wrong', 'correct', 'wrong', 'wrong', 'correct', 'correct']);
    expect(order).toEqual(['a', 'b', 'c', 'a#1', 'c#1', 'a#2']);
    expect(session.finished).toBe(true);
    expect(session.stats).toMatchObject({ firstTry: 1, mistakes: 3 });
    expect(session.stats.accuracy).toBeCloseTo(1 / 3);
  });

  it('only advances the progress bar for solved exercises', () => {
    const session = new LessonSession(lesson);
    play(session, ['wrong']);
    expect(session.progress).toBe(0);
    play(session, ['correct']);
    expect(session.progress).toBeCloseTo(1 / 3);
  });

  it('counts "almost right" answers as correct', () => {
    const session = new LessonSession([exercise('a')]);
    session.answer({ verdict: 'typo' });
    session.next();
    expect(session.finished).toBe(true);
    expect(session.stats.firstTry).toBe(1);
  });

  it('counts wrong pairs as mistakes without repeating the exercise', () => {
    const session = new LessonSession([exercise('a')]);
    session.answer({ verdict: 'correct', mistakes: 2 });
    session.next();
    expect(session.finished).toBe(true);
    expect(session.stats).toMatchObject({ firstTry: 0, mistakes: 2, accuracy: 0 });
  });

  it('leaves skipped exercises out of the accuracy', () => {
    const session = new LessonSession(lesson);
    play(session, ['skip', 'correct', 'correct']);
    expect(session.stats).toEqual({ exercises: 3, firstTry: 2, mistakes: 0, skipped: 1, accuracy: 1, bestCombo: 2, combos: 0 });
  });

  it('rejects empty lessons', () => {
    expect(() => new LessonSession([])).toThrow();
  });
});

describe('combos', () => {
  it('counts right answers in a row and every full combo of five', () => {
    const session = new LessonSession(Array.from({ length: 12 }, (_, i) => exercise(String(i))));
    const results = ['correct', 'correct', 'typo', 'correct', 'correct', 'correct', 'wrong', 'correct', 'correct', 'correct', 'correct', 'correct', 'correct'] as const;
    const seen: number[] = [];
    for (const verdict of results) {
      session.answer({ verdict });
      seen.push(session.combo);
      session.next();
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6]);
    expect(session.stats.bestCombo).toBe(6);
    expect(session.stats.combos).toBe(2);
  });
});

describe('shuffle', () => {
  it('keeps all items and does not change the input', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input, () => 0);
    expect(result.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('uses the given random source', () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
});

describe('checkpointExercises', () => {
  it('mixes exercises from all lessons, up to the given count', () => {
    const lessons = [{ exercises: [exercise('a'), exercise('b')] }, { exercises: [exercise('c')] }];
    expect(checkpointExercises(lessons, 12)).toHaveLength(3);
    expect(checkpointExercises(lessons, 2)).toHaveLength(2);
  });
});
