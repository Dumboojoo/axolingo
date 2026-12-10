/**
 * What every exercise component shares with the lesson player.
 *
 * Each exercise component:
 * - receives the exercise, the context and `disabled` (true after checking),
 * - calls `onready(true)` once an answer can be checked,
 * - exports `check()`, which the player calls on "Check".
 */
import type { Verdict } from '#lib/lesson/answer-check.ts';

export interface ExerciseContext {
  courseId: string;
  /** Language being learned (for speech and lower-casing). */
  targetLanguage: string;
  sourceLanguage: string;
  /** Letters for the special-character buttons, e.g. ["á", "ñ", "¿"]. */
  specialCharacters: readonly string[];
}

export interface CheckResult {
  verdict: Verdict;
  /** The correct answer, shown when the answer wasn't exactly right. */
  solution?: string;
  /** Wrong picks inside the exercise (match pairs). */
  mistakes?: number;
}

export interface ExerciseHandle {
  check(): CheckResult;
}
