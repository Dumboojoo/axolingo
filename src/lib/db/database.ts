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
import type { NodeProgress } from '#lib/lesson/path.ts';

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

/** One finished lesson or checkpoint, kept for statistics and streaks (later phases). */
export interface LessonSessionRecord {
  id?: number;
  courseId: string;
  unitId: string;
  /** A lesson ID or `#checkpoint`. */
  nodeId: string;
  startedAt: number;
  finishedAt: number;
  exercises: number;
  firstTry: number;
  mistakes: number;
  skipped: number;
  accuracy: number;
}

export type AxolingoDatabase = Dexie & {
  courses: EntityTable<InstalledCourse, 'id'>;
  courseFiles: Table<CourseFile, [string, string]>;
  /** Progress per lesson and checkpoint, see #lib/lesson/path.ts. */
  progress: Table<NodeProgress, [string, string, string]>;
  sessions: EntityTable<LessonSessionRecord, 'id'>;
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
  return db;
}

let database: AxolingoDatabase | undefined;

/** The shared database instance, opened on first use. */
export function getDatabase(): AxolingoDatabase {
  database ??= openDatabase();
  return database;
}
