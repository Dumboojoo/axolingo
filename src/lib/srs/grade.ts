/**
 * Grades for spaced repetition: how a word or grammar topic went in a session.
 * Kept apart from the scheduler, so the lesson flow doesn't need to load FSRS.
 */
import type { Verdict } from '#lib/lesson/answer-check.ts';

/** Wrong, right with a small slip (typo, missing accent, a wrong pair), or right. */
export type Grade = 'again' | 'hard' | 'good';

const ORDER: Record<Grade, number> = { again: 0, hard: 1, good: 2 };

/** The worse of two grades, used when several exercises of a session practise the same item. */
export function worseGrade(a: Grade, b: Grade): Grade {
  return ORDER[a] <= ORDER[b] ? a : b;
}

/** The grade of one answered exercise. */
export function gradeFor(result: { verdict: Verdict; mistakes?: number }): Grade {
  if (result.verdict === 'wrong') return 'again';
  if (result.verdict !== 'correct' || (result.mistakes ?? 0) > 0) return 'hard';
  return 'good';
}
