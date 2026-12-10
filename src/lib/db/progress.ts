/**
 * Learning progress: which lessons and checkpoints are done, and a record of
 * every finished lesson.
 */
import type { NodeProgress } from '#lib/lesson/path.ts';
import type { SessionStats } from '#lib/lesson/session.svelte.ts';
import { getDatabase, type AxolingoDatabase, type LessonSessionRecord } from './database.ts';

export function getProgress(courseId: string, db: AxolingoDatabase = getDatabase()): Promise<NodeProgress[]> {
  return db.progress.where('courseId').equals(courseId).toArray();
}

export interface FinishedLesson {
  courseId: string;
  unitId: string;
  nodeId: string;
  startedAt: number;
  finishedAt: number;
  stats: SessionStats;
}

/** Saves a finished lesson and updates the progress of its node, in one transaction. */
export async function recordLesson(
  lesson: FinishedLesson,
  db: AxolingoDatabase = getDatabase()
): Promise<NodeProgress> {
  const { courseId, unitId, nodeId, stats } = lesson;
  const session: LessonSessionRecord = {
    courseId,
    unitId,
    nodeId,
    startedAt: lesson.startedAt,
    finishedAt: lesson.finishedAt,
    exercises: stats.exercises,
    firstTry: stats.firstTry,
    mistakes: stats.mistakes,
    skipped: stats.skipped,
    accuracy: stats.accuracy
  };

  return db.transaction('rw', db.progress, db.sessions, async () => {
    const previous = await db.progress.get([courseId, unitId, nodeId]);
    const progress: NodeProgress = {
      courseId,
      unitId,
      nodeId,
      completions: (previous?.completions ?? 0) + 1,
      bestAccuracy: Math.max(previous?.bestAccuracy ?? 0, stats.accuracy),
      lastCompletedAt: lesson.finishedAt
    };
    await db.sessions.add(session);
    await db.progress.put(progress);
    return progress;
  });
}
