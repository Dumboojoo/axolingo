import { describe, expect, it } from 'vitest';
import { testCourse } from '#lib/course/test-course.ts';
import type { ItemState } from '#lib/db/database.ts';
import type { MemoryCard } from '#lib/srs/scheduler.ts';
import { daysBetween, localDay } from './days.ts';
import { languageScore } from './score.ts';
import { learningStats } from './statistics.ts';

const words = (...ids: string[]) => ids.map((id): [string, string, string] => [id, id, `de-${id}`]);

/** A fake memory state: `secure` decides whether the test predicate counts it as secure. */
function state(courseId: string, itemId: string, secure: boolean, extra: Partial<ItemState> = {}): ItemState {
  return {
    courseId,
    itemId,
    due: 0,
    card: { stability: secure ? 30 : 1, difficulty: 5 } as MemoryCard,
    right: 1,
    wrong: 0,
    firstSeenAt: 0,
    ...extra
  };
}
const isSecure = (card: MemoryCard) => card.stability >= 7;

describe('language score', () => {
  const a1 = testCourse(
    [
      { id: 'u1', words: words('hola', 'adios', 'si', 'no', 'bien'), grammar: ['punct'] },
      { id: 'u2', level: 'A2', words: words('ayer', 'manana') }
    ],
    { id: 'c1', level: 'A1' }
  );

  it('counts secure words and grammar topics', () => {
    const score = languageScore(
      [a1],
      [state('c1', 'hola', true), state('c1', 'adios', true), state('c1', 'si', false), state('c1', 'punct', true)],
      isSecure
    );
    expect(score.score).toBe(3);
    expect(score.words).toEqual({ total: 7, learned: 3, secure: 2 });
    expect(score.grammar).toEqual({ total: 1, learned: 1, secure: 1 });
  });

  it('places the learner in a level by the share of secure items', () => {
    const someA1 = languageScore([a1], [state('c1', 'hola', true)], isSecure);
    expect(someA1.reached).toBeUndefined();
    expect(someA1.next?.level).toBe('A1');
    expect(someA1.next?.share).toBeCloseTo(1 / 6);
    expect(someA1.levels.map((level) => level.level)).toEqual(['A1', 'A2']);

    // 5 of 6 A1 items (83 %) → A1 reached, A2 is next.
    const mostA1 = languageScore(
      [a1],
      ['hola', 'adios', 'si', 'no', 'punct'].map((id) => state('c1', id, true)),
      isSecure
    );
    expect(mostA1.reached).toBe('A1');
    expect(mostA1.next?.level).toBe('A2');
  });

  it('counts a word taught by two courses once', () => {
    const other = testCourse([{ id: 'x', words: [['hello', '¡Hola!', 'hallo']] }], { id: 'c2' });
    const score = languageScore([a1, other], [state('c2', 'hello', true)], isSecure);
    expect(score.words.total).toBe(7);
    expect(score.words.secure).toBe(1);
  });

  it('is zero without any practice', () => {
    expect(languageScore([a1], [], isSecure)).toMatchObject({ score: 0, reached: undefined });
  });
});

describe('learning statistics', () => {
  const course = testCourse([{ id: 'u', words: words('hola', 'adios', 'si') }], { id: 'c' });
  const session = (nodeId: string, minutes: number, firstTry: number, exercises: number, skipped = 0) => ({
    courseId: 'c',
    unitId: 'u',
    nodeId,
    startedAt: 0,
    finishedAt: minutes * 60_000,
    exercises,
    firstTry,
    mistakes: exercises - firstTry,
    skipped,
    accuracy: firstTry / exercises
  });

  it('adds up lessons, reviews, accuracy and capped study time', () => {
    const stats = learningStats(
      [course],
      [session('l1', 5, 8, 10), session('#review', 3, 4, 6, 2), session('l2', 600, 10, 10)],
      []
    );
    expect(stats.lessons).toBe(2);
    expect(stats.reviews).toBe(1);
    expect(stats.accuracy).toBeCloseTo(22 / 24);
    expect(stats.studyMs).toBe((5 + 3 + 30) * 60_000);
  });

  it('lists the hardest words first and ignores words never wrong', () => {
    const stats = learningStats(
      [course],
      [],
      [
        state('c', 'hola', false, { wrong: 1, right: 5 }),
        state('c', 'adios', false, { wrong: 3, right: 1 }),
        state('c', 'si', false, { wrong: 0, right: 2 })
      ]
    );
    expect(stats.hardestWords.map((hard) => hard.word.id)).toEqual(['adios', 'hola']);
    expect(stats.accuracy).toBeUndefined();
  });
});

describe('days', () => {
  it('formats local days and counts the days between them', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(daysBetween('2026-03-28', '2026-04-02')).toBe(5);
    expect(daysBetween('2026-04-02', '2026-03-28')).toBe(-5);
  });
});
