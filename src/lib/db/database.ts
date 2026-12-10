/**
 * The app's IndexedDB database (via Dexie, https://dexie.org).
 *
 * Each course is stored separately under its own ID: one record with the
 * validated course content, plus one record per image/audio file. Nothing a
 * course contains can reach other courses, learning progress or settings.
 *
 * To change the structure later, add a new `db.version(n)` block; never edit
 * an existing one (users' browsers already have that version).
 */
import { Dexie, type EntityTable, type Table } from 'dexie';
import type { Course, CourseSource, CourseStats } from '#lib/course/types.ts';
import type { DayRecord } from '#lib/game/streak.ts';
import { sessionKind, sessionXp } from '#lib/game/xp.ts';
import type { NodeProgress } from '#lib/lesson/path.ts';
import { localDay } from '#lib/stats/days.ts';
import { SESSION_TIME_CAP_MS } from '#lib/stats/statistics.ts';
import type { MemoryCard } from '#lib/srs/scheduler.ts';

export interface InstalledCourse {
  id: string;
  course: Course;
  stats: CourseStats;
  source: CourseSource;
  sha256?: string;
  sizeBytes: number;
  installedAt: number;
  updatedAt: number;
}

export interface CourseFile {
  courseId: string;
  /** Path inside the course, e.g. `audio/hola.mp3`. */
  path: string;
  mime: string;
  data: ArrayBuffer;
}

/** One finished lesson, checkpoint or review, kept for statistics and streaks. */
export interface LessonSessionRecord {
  id?: number;
  courseId: string;
  /** Empty for reviews (they mix all units). */
  unitId: string;
  /** A lesson ID, `#checkpoint` or `#review`. */
  nodeId: string;
  startedAt: number;
  finishedAt: number;
  exercises: number;
  firstTry: number;
  mistakes: number;
  skipped: number;
  accuracy: number;
  /** XP earned (Phase 5; older records have none). */
  xp?: number;
  bestCombo?: number;
}

/** The spaced-repetition state of one word or grammar topic of a course. */
export interface ItemState {
  courseId: string;
  /** A word or grammar ID (they share one namespace per course). */
  itemId: string;
  /** When the item should be reviewed next, in ms since 1970 (a copy of `card.dueAt`). */
  due: number;
  /** The FSRS memory state, see #lib/srs/scheduler.ts. */
  card: MemoryCard;
  /** Sessions in which the item was right (also with a small slip) or wrong at the first try. */
  right: number;
  wrong: number;
  firstSeenAt: number;
}

/** The language score of one day, for the history chart. */
export interface ScoreSnapshot {
  /** Target language code, e.g. `es`. */
  language: string;
  /** Local date, `YYYY-MM-DD`. */
  day: string;
  score: number;
  words: number;
  grammar: number;
}

export interface AchievementRecord {
  /** See ACHIEVEMENTS in #lib/game/achievements.ts. */
  id: string;
  unlockedAt: number;
  /** Shown to the learner (result screen or notification). */
  seen: boolean;
}

/** Game state that isn't derived from the history. One record, id `me`. */
export interface ProfileRecord {
  id: 'me';
  /** Streak freezes ready to use. */
  freezes: number;
  /** XP collected towards the next freeze. */
  freezeXp: number;
}

export type AxolingoDatabase = Dexie & {
  courses: EntityTable<InstalledCourse, 'id'>;
  courseFiles: Table<CourseFile, [string, string]>;
  /** Progress per lesson and checkpoint, see #lib/lesson/path.ts. */
  progress: Table<NodeProgress, [string, string, string]>;
  sessions: EntityTable<LessonSessionRecord, 'id'>;
  items: Table<ItemState, [string, string]>;
  scores: Table<ScoreSnapshot, [string, string]>;
  /** Activity per calendar day (streaks, daily goal). Not tied to courses, so deleting one keeps the streak. */
  days: EntityTable<DayRecord, 'day'>;
  achievements: EntityTable<AchievementRecord, 'id'>;
  profile: EntityTable<ProfileRecord, 'id'>;
};

export function openDatabase(name = 'axolingo'): AxolingoDatabase {
  const db = new Dexie(name) as AxolingoDatabase;
  db.version(1).stores({
    courses: 'id',
    courseFiles: '[courseId+path], courseId'
  });
  // Phase 3: learning progress.
  db.version(2).stores({
    progress: '[courseId+unitId+nodeId], courseId',
    sessions: '++id, courseId, finishedAt'
  });
  // Phase 4: spaced repetition and the language score.
  db.version(3).stores({
    items: '[courseId+itemId], courseId',
    scores: '[language+day], language'
  });
  // Phase 5: streaks, XP and achievements. Days with sessions from before
  // carry over, with the XP those sessions would have earned.
  db.version(4)
    .stores({
      days: 'day',
      achievements: 'id',
      profile: 'id'
    })
    .upgrade(async (transaction) => {
      const days = new Map<string, DayRecord>();
      await transaction
        .table<LessonSessionRecord>('sessions')
        .each((session) => {
          const day = localDay(new Date(session.finishedAt));
          const record = days.get(day) ?? { day, xp: 0, sessions: 0, studyMs: 0 };
          record.xp += sessionXp(sessionKind(session.nodeId), { ...session, bestCombo: 0, combos: 0 }).total;
          record.sessions++;
          record.studyMs += Math.min(Math.max(0, session.finishedAt - session.startedAt), SESSION_TIME_CAP_MS);
          days.set(day, record);
        });
      await transaction.table<DayRecord>('days').bulkPut([...days.values()]);
    });
  return db;
}

let database: AxolingoDatabase | undefined;

/** The shared database instance, opened on first use. */
export function getDatabase(): AxolingoDatabase {
  database ??= openDatabase();
  return database;
}
