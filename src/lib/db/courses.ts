/**
 * Installing, listing and deleting courses.
 */
import type { ImportPreview } from '#lib/import/index.ts';
import { getDatabase, type AxolingoDatabase, type CourseFile, type InstalledCourse } from './database.ts';

/**
 * Stores a validated course. Everything happens in ONE transaction: if anything
 * fails, nothing is changed and an existing older version stays intact.
 */
export async function installCourse(
  preview: ImportPreview,
  db: AxolingoDatabase = getDatabase()
): Promise<InstalledCourse> {
  const now = Date.now();
  const id = preview.course.id;

  const files: CourseFile[] = [...preview.media.values()].map((file) => ({
    courseId: id,
    path: file.path,
    mime: file.mime,
    // Copy into a standalone ArrayBuffer (the bytes may be a view into a larger buffer).
    data: file.bytes.slice().buffer
  }));

  const record = await db.transaction('rw', db.courses, db.courseFiles, async () => {
    const existing = await db.courses.get(id);
    const installed: InstalledCourse = {
      id,
      course: preview.course,
      stats: preview.stats,
      source: preview.source,
      sha256: preview.sha256,
      sizeBytes: preview.sizeBytes,
      installedAt: existing?.installedAt ?? now,
      updatedAt: now
    };
    await db.courseFiles.where('courseId').equals(id).delete();
    await db.courseFiles.bulkAdd(files);
    await db.courses.put(installed);
    return installed;
  });

  await requestPersistentStorage();
  return record;
}

/** Asks the browser not to evict our data when storage runs low (offline first). */
async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // Not supported or refused: the app still works, the browser may just clean up more eagerly.
  }
}

export async function listCourses(db: AxolingoDatabase = getDatabase()): Promise<InstalledCourse[]> {
  const courses = await db.courses.toArray();
  return courses.sort((a, b) => a.course.name.localeCompare(b.course.name));
}

export function getCourse(
  id: string,
  db: AxolingoDatabase = getDatabase()
): Promise<InstalledCourse | undefined> {
  return db.courses.get(id);
}

/**
 * Removes a course with all of its files and the learning progress in it. The
 * score history of its language goes too, unless another course teaches it.
 */
export async function deleteCourse(id: string, db: AxolingoDatabase = getDatabase()): Promise<void> {
  const tables = [db.courses, db.courseFiles, db.progress, db.sessions, db.items, db.scores];
  await db.transaction('rw', tables, async () => {
    const language = (await db.courses.get(id))?.course.target_language;
    await db.courseFiles.where('courseId').equals(id).delete();
    await db.progress.where('courseId').equals(id).delete();
    await db.sessions.where('courseId').equals(id).delete();
    await db.items.where('courseId').equals(id).delete();
    await db.courses.delete(id);
    if (language) {
      const others = await db.courses.filter((other) => other.course.target_language === language).count();
      if (others === 0) await db.scores.where('language').equals(language).delete();
    }
  });
}

/** An image or audio file of a course as a Blob (e.g. for `URL.createObjectURL`). */
export async function getCourseFile(
  courseId: string,
  path: string,
  db: AxolingoDatabase = getDatabase()
): Promise<Blob | undefined> {
  const file = await db.courseFiles.get([courseId, path]);
  return file ? new Blob([file.data], { type: file.mime }) : undefined;
}
