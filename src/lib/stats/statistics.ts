/**
 * Learning statistics of a language: finished lessons, accuracy, study time
 * and the words that caused the most trouble.
 */
import type { Course, VocabularyItem } from '#lib/course/types.ts';
import type { ItemState, LessonSessionRecord } from '#lib/db/database.ts';
import { REVIEW } from '#lib/lesson/path.ts';

/** A session counts with at most this much time, so a lesson left open overnight doesn't count as hours of study. */
export const SESSION_TIME_CAP_MS = 30 * 60_000;

export interface HardWord {
  courseId: string;
  language: string;
  word: VocabularyItem;
  /** Sessions in which the word was wrong / right at the first try. */
  wrong: number;
  right: number;
}

export interface LearningStats {
  /** Finished lessons and checkpoints. */
  lessons: number;
  reviews: number;
  /** Share of exercises right at the first try, 0–1. Undefined before the first session. */
  accuracy?: number;
  studyMs: number;
  /** Words with the most wrong answers, hardest first. */
  hardestWords: HardWord[];
}

export function learningStats(
  courses: readonly Course[],
  sessions: readonly LessonSessionRecord[],
  states: readonly ItemState[],
  hardestLimit = 5
): LearningStats {
  let lessons = 0;
  let reviews = 0;
  let firstTry = 0;
  let counted = 0;
  let studyMs = 0;
  for (const session of sessions) {
    if (session.nodeId === REVIEW) reviews++;
    else lessons++;
    firstTry += session.firstTry;
    counted += session.exercises - session.skipped;
    studyMs += Math.min(Math.max(0, session.finishedAt - session.startedAt), SESSION_TIME_CAP_MS);
  }

  const words = new Map<string, { course: Course; word: VocabularyItem }>();
  for (const course of courses) {
    for (const unit of course.units) {
      for (const word of unit.vocabulary) words.set(`${course.id}\u0000${word.id}`, { course, word });
    }
  }

  const hardestWords = states
    .filter((state) => state.wrong > 0)
    .flatMap((state): (HardWord & { difficulty: number })[] => {
      const found = words.get(`${state.courseId}\u0000${state.itemId}`);
      if (!found) return [];
      return [
        {
          courseId: state.courseId,
          language: found.course.target_language,
          word: found.word,
          wrong: state.wrong,
          right: state.right,
          difficulty: state.card.difficulty
        }
      ];
    })
    .sort(
      (a, b) =>
        b.wrong - a.wrong ||
        b.wrong / (b.wrong + b.right) - a.wrong / (a.wrong + a.right) ||
        b.difficulty - a.difficulty
    )
    .slice(0, hardestLimit)
    .map(({ difficulty: _difficulty, ...word }) => word);

  return {
    lessons,
    reviews,
    accuracy: counted > 0 ? firstTry / counted : undefined,
    studyMs,
    hardestWords
  };
}
