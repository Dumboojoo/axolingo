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

export type AxolingoDatabase = Dexie & {
  courses: EntityTable<InstalledCourse, 'id'>;
  courseFiles: Table<CourseFile, [string, string]>;
};

export function openDatabase(name = 'axolingo'): AxolingoDatabase {
  const db = new Dexie(name) as AxolingoDatabase;
  db.version(1).stores({
    courses: 'id',
    courseFiles: '[courseId+path], courseId'
  });
  return db;
}

let database: AxolingoDatabase | undefined;

/** The shared database instance, opened on first use. */
export function getDatabase(): AxolingoDatabase {
  database ??= openDatabase();
  return database;
}
