/**
 * Reading the learning data: memory states of items, finished sessions and the
 * language score history. Calculations on them live in #lib/srs and #lib/stats.
 */
import { getDatabase, type AxolingoDatabase, type ItemState, type LessonSessionRecord, type ScoreSnapshot } from './database.ts';

export function getItemStates(
  courseIds: readonly string[],
  db: AxolingoDatabase = getDatabase()
): Promise<ItemState[]> {
  return db.items.where('courseId').anyOf(courseIds).toArray();
}

export function getSessions(
  courseIds: readonly string[],
  db: AxolingoDatabase = getDatabase()
): Promise<LessonSessionRecord[]> {
  return db.sessions.where('courseId').anyOf(courseIds).toArray();
}

/** Stores the score of a day; a later score of the same day replaces it. */
export async function saveScore(snapshot: ScoreSnapshot, db: AxolingoDatabase = getDatabase()): Promise<void> {
  await db.scores.put(snapshot);
}

/** All stored scores of a language, oldest first. */
export async function getScoreHistory(
  language: string,
  db: AxolingoDatabase = getDatabase()
): Promise<ScoreSnapshot[]> {
  const snapshots = await db.scores.where('language').equals(language).toArray();
  return snapshots.sort((a, b) => a.day.localeCompare(b.day));
}
