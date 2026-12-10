/**
 * Learning progress: which lessons and checkpoints are done, a record of every
 * finished session, and the spaced-repetition state of every practised item.
 */
import { REVIEW, type NodeProgress } from '#lib/lesson/path.ts';
import type { SessionStats } from '#lib/lesson/session.svelte.ts';
import type { Grade } from '#lib/srs/grade.ts';
import { getScheduler, reviewCard } from '#lib/srs/scheduler.ts';
import { getDatabase, type AxolingoDatabase, type ItemState, type LessonSessionRecord } from './database.ts';

export function getProgress(courseId: string, db: AxolingoDatabase = getDatabase()): Promise<NodeProgress[]> {
  return db.progress.where('courseId').equals(courseId).toArray();
}

export interface FinishedSession {
  courseId: string;
  /** Empty for reviews. */
  unitId: string;
  /** A lesson ID, CHECKPOINT or REVIEW. */
  nodeId: string;
  startedAt: number;
  finishedAt: number;
  stats: SessionStats;
  /** Grade per word or grammar ID, see LessonSession.grades. */
  grades?: ReadonlyMap<string, Grade>;
}

/**
 * Saves a finished session in one transaction: the session record, the new
 * memory state of every graded item and, for lessons and checkpoints, the
 * progress of the node. Returns that node progress (undefined for reviews).
 */
export async function recordSession(
  session: FinishedSession,
  db: AxolingoDatabase = getDatabase()
): Promise<NodeProgress | undefined> {
  const { courseId, unitId, nodeId, stats } = session;
  const record: LessonSessionRecord = {
    courseId,
    unitId,
    nodeId,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    exercises: stats.exercises,
    firstTry: stats.firstTry,
    mistakes: stats.mistakes,
    skipped: stats.skipped,
    accuracy: stats.accuracy
  };
  const grades = [...(session.grades ?? new Map<string, Grade>())];
  // Created before the transaction: IndexedDB transactions end when they wait for anything else.
  const scheduler = await getScheduler();
  const now = new Date(session.finishedAt);

  return db.transaction('rw', [db.progress, db.sessions, db.items], async () => {
    await db.sessions.add(record);

    const previous = await db.items.bulkGet(grades.map(([itemId]) => [courseId, itemId]));
    const states = grades.map(([itemId, grade], index): ItemState => {
      const old = previous[index];
      const card = reviewCard(scheduler, old?.card, grade, now);
      return {
        courseId,
        itemId,
        due: card.dueAt.getTime(),
        card,
        right: (old?.right ?? 0) + (grade === 'again' ? 0 : 1),
        wrong: (old?.wrong ?? 0) + (grade === 'again' ? 1 : 0),
        firstSeenAt: old?.firstSeenAt ?? session.finishedAt
      };
    });
    await db.items.bulkPut(states);

    if (nodeId === REVIEW) return undefined;
    const old = await db.progress.get([courseId, unitId, nodeId]);
    const progress: NodeProgress = {
      courseId,
      unitId,
      nodeId,
      completions: (old?.completions ?? 0) + 1,
      bestAccuracy: Math.max(old?.bestAccuracy ?? 0, stats.accuracy),
      lastCompletedAt: session.finishedAt
    };
    await db.progress.put(progress);
    return progress;
  });
}
