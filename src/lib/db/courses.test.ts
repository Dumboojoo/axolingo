// fake-indexeddb provides IndexedDB in Node. It must be loaded before Dexie.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { importCourseArchive, type ImportPreview } from '#lib/import/index.ts';
import { validCourse, zip } from '#lib/import/test-helpers.ts';
import { deleteCourse, getCourse, getCourseFile, installCourse, listCourses } from './courses.ts';
import { openDatabase, type AxolingoDatabase } from './database.ts';
import { getScoreHistory, saveScore } from './learning.ts';
import { getProgress, recordSession } from './progress.ts';

let db: AxolingoDatabase;
let testRun = 0;

beforeEach(() => {
  db = openDatabase(`axolingo-test-${++testRun}`);
});

async function preview(changes: { id?: string; version?: string; name?: string } = {}): Promise<ImportPreview> {
  const tree = validCourse();
  tree['manifest.json'] = { ...(tree['manifest.json'] as object), ...changes };
  const result = await importCourseArchive(zip(tree), { type: 'file', name: 'test.axo' });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.preview;
}

function finished(courseId: string, accuracy: number, grades: Record<string, 'again' | 'hard' | 'good'> = {}, nodeId = 'hello') {
  return {
    courseId,
    unitId: nodeId === '#review' ? '' : 'basics',
    nodeId,
    startedAt: 1000,
    finishedAt: 2000,
    stats: { exercises: 3, firstTry: Math.round(accuracy * 3), mistakes: 0, skipped: 0, accuracy, bestCombo: 0, combos: 0 },
    grades: new Map(Object.entries(grades))
  };
}

describe('learning progress', () => {
  it('counts completions and keeps the best accuracy', async () => {
    await recordSession(finished('c', 0.5), db);
    await recordSession(finished('c', 1), db);
    const progress = await recordSession(finished('c', 0.75), db);

    expect(progress).toMatchObject({ completions: 3, bestAccuracy: 1, lastCompletedAt: 2000 });
    expect(await getProgress('c', db)).toEqual([progress]);
    expect(await db.sessions.count()).toBe(3);
  });

  it('stores a memory state per practised item and counts right and wrong sessions', async () => {
    await recordSession(finished('c', 1, { hola: 'good', adios: 'again' }), db);
    await recordSession(finished('c', 1, { hola: 'hard', adios: 'good' }), db);

    const hola = await db.items.get(['c', 'hola']);
    const adios = await db.items.get(['c', 'adios']);
    expect(hola).toMatchObject({ right: 2, wrong: 0, firstSeenAt: 2000 });
    expect(adios).toMatchObject({ right: 1, wrong: 1 });
    expect(hola?.card.reps).toBe(2);
    expect(hola?.due).toBe(hola?.card.dueAt.getTime());
    expect(hola!.due).toBeGreaterThan(2000);
  });

  it('records reviews without touching the learning path', async () => {
    const progress = await recordSession(finished('c', 1, { hola: 'good' }, '#review'), db);
    expect(progress).toBeUndefined();
    expect(await getProgress('c', db)).toEqual([]);
    expect(await db.sessions.count()).toBe(1);
    expect(await db.items.count()).toBe(1);
  });
});

describe('course storage', () => {
  it('installs a course with its media files', async () => {
    await installCourse(await preview(), db);

    const installed = await getCourse('test.course', db);
    expect(installed?.course.name).toBe('Test course');
    expect(installed?.stats.lessons).toBe(1);

    const audio = await getCourseFile('test.course', 'audio/hola.mp3', db);
    expect(audio?.type).toBe('audio/mpeg');
    expect(audio?.size).toBeGreaterThan(0);
  });

  it('keeps several courses side by side, sorted by name', async () => {
    await installCourse(await preview({ id: 'b.course', name: 'Zulu' }), db);
    await installCourse(await preview({ id: 'a.course', name: 'Alpha' }), db);
    expect((await listCourses(db)).map((c) => c.course.name)).toEqual(['Alpha', 'Zulu']);
  });

  it('replaces a course on update and keeps the install date', async () => {
    const first = await installCourse(await preview({ version: '1.0.0' }), db);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await installCourse(await preview({ version: '1.1.0' }), db);

    expect(second.installedAt).toBe(first.installedAt);
    expect(second.updatedAt).toBeGreaterThan(first.updatedAt);
    expect((await getCourse('test.course', db))?.course.version).toBe('1.1.0');
    expect(await db.courses.count()).toBe(1);
  });

  it('deletes a course with its files and progress, without touching other courses', async () => {
    await installCourse(await preview({ id: 'keep.me' }), db);
    await installCourse(await preview({ id: 'delete.me' }), db);
    await recordSession(finished('keep.me', 1), db);
    await recordSession(finished('delete.me', 1), db);
    await deleteCourse('delete.me', db);

    expect(await getCourse('delete.me', db)).toBeUndefined();
    expect(await db.courseFiles.where('courseId').equals('delete.me').count()).toBe(0);
    expect(await getProgress('delete.me', db)).toEqual([]);
    expect(await db.sessions.where('courseId').equals('delete.me').count()).toBe(0);
    expect(await getCourseFile('keep.me', 'audio/hola.mp3', db)).toBeDefined();
    expect(await getProgress('keep.me', db)).toHaveLength(1);
  });

  it('deletes the memory states of a course, and the score history once no course teaches the language', async () => {
    await installCourse(await preview({ id: 'one' }), db);
    await installCourse(await preview({ id: 'two' }), db);
    await recordSession(finished('one', 1, { hola: 'good' }), db);
    await recordSession(finished('two', 1, { hola: 'good' }), db);
    await saveScore({ language: 'es', day: '2026-01-01', score: 3, words: 3, grammar: 0 }, db);

    await deleteCourse('one', db);
    expect(await db.items.where('courseId').equals('one').count()).toBe(0);
    expect(await db.items.where('courseId').equals('two').count()).toBe(1);
    expect(await getScoreHistory('es', db)).toHaveLength(1);

    await deleteCourse('two', db);
    expect(await getScoreHistory('es', db)).toEqual([]);
  });

  it('keeps the progress when a course is updated', async () => {
    await installCourse(await preview({ version: '1.0.0' }), db);
    await recordSession(finished('test.course', 1), db);
    await installCourse(await preview({ version: '1.1.0' }), db);
    expect(await getProgress('test.course', db)).toHaveLength(1);
  });

  it('never leaves a half-installed course behind', async () => {
    await installCourse(await preview({ version: '1.0.0' }), db);

    // Two media entries with the same path make the database write fail halfway.
    const broken = await preview({ version: '2.0.0' });
    const audio = broken.media.get('audio/hola.mp3')!;
    broken.media.set('duplicate', audio);

    await expect(installCourse(broken, db)).rejects.toThrow();
    expect((await getCourse('test.course', db))?.course.version).toBe('1.0.0');
    expect(await db.courseFiles.where('courseId').equals('test.course').count()).toBe(2);
  });
});
