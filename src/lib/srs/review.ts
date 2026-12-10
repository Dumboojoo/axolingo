/**
 * The daily review: which items are due, and which exercises practise them.
 *
 * A review uses the course's own exercises (via their `teaches` lists), so it
 * needs nothing extra from course authors. Every item that was ever practised
 * was taught by at least one exercise, so a due item can always be reviewed.
 */
import type { Course, Exercise } from '#lib/course/types.ts';
import type { ItemState } from '#lib/db/database.ts';
import { shuffle } from '#lib/lesson/session.svelte.ts';

/** At most this many exercises per review round. */
export const REVIEW_SIZE = 15;

/** IDs of all words and grammar topics of a course. */
export function courseItemIds(course: Course): Set<string> {
  const ids = new Set<string>();
  for (const unit of course.units) {
    for (const word of unit.vocabulary) ids.add(word.id);
    for (const topic of unit.grammar) ids.add(topic.id);
  }
  return ids;
}

/**
 * States of items that still exist in the course. An update of a course can
 * remove items; their states are kept (in case they come back) but ignored.
 */
export function currentStates(states: readonly ItemState[], course: Course): ItemState[] {
  const ids = courseItemIds(course);
  return states.filter((state) => state.courseId === course.id && ids.has(state.itemId));
}

/** Items due at `now`, most overdue first. */
export function dueStates(states: readonly ItemState[], course: Course, now: number): ItemState[] {
  return currentStates(states, course)
    .filter((state) => state.due <= now)
    .sort((a, b) => a.due - b.due);
}

export interface ReviewSummary {
  /** Items practised at least once. */
  learned: number;
  due: number;
  /** When the next item becomes due, if none is due now. */
  nextDue?: number;
}

export function reviewSummary(states: readonly ItemState[], course: Course, now: number): ReviewSummary {
  const current = currentStates(states, course);
  const due = current.filter((state) => state.due <= now).length;
  const upcoming = current.filter((state) => state.due > now).map((state) => state.due);
  return {
    learned: current.length,
    due,
    nextDue: due === 0 && upcoming.length > 0 ? Math.min(...upcoming) : undefined
  };
}

/**
 * Picks exercises for a review round: for each due item (most overdue first)
 * one exercise that practises it, preferring exercises that cover several due
 * items at once. Ties are broken at random, so reviews don't always look the same.
 */
export function reviewExercises(
  course: Course,
  dueIds: readonly string[],
  limit: number = REVIEW_SIZE,
  random: () => number = Math.random
): Exercise[] {
  const byItem = new Map<string, Exercise[]>();
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      for (const exercise of lesson.exercises) {
        for (const id of exercise.teaches ?? []) {
          const list = byItem.get(id) ?? [];
          list.push(exercise);
          byItem.set(id, list);
        }
      }
    }
  }

  const open = new Set(dueIds);
  const chosen: Exercise[] = [];
  for (const id of dueIds) {
    if (chosen.length >= limit) break;
    if (!open.has(id)) continue;
    const candidates = shuffle(byItem.get(id) ?? [], random).filter((exercise) => !chosen.includes(exercise));
    let best: Exercise | undefined;
    let bestCover = 0;
    for (const candidate of candidates) {
      const cover = (candidate.teaches ?? []).filter((other) => open.has(other)).length;
      if (cover > bestCover) {
        best = candidate;
        bestCover = cover;
      }
    }
    if (!best) continue;
    chosen.push(best);
    for (const covered of best.teaches ?? []) open.delete(covered);
  }
  return shuffle(chosen, random);
}
