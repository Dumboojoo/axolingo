/**
 * The secure import layer. EVERY course import goes through here, whatever its source:
 *
 *   .axo file ─┐
 *   folder ────┼─► archive checks ─► course validation ─► preview ─► (user confirms) ─► install
 *   URL ───────┤   (paths, types,      (schemas, IDs,
 *   bundled ───┘    sizes, zip bombs)   references)
 *
 * Nothing is stored here. The result is a preview that the user confirms first;
 * only then is the course written to the database (see #lib/db/courses.ts).
 */
import { LIMITS } from '#lib/course/limits.ts';
import { courseStats, type Course, type CourseSource, type CourseStats } from '#lib/course/types.ts';
import { compareVersions } from '#lib/course/version.ts';
import type { Archive, ArchiveFile } from './archive.ts';
import { loadCourse } from './course-loader.ts';
import { downloadCourse, sha256Hex, type DownloadOptions } from './download.ts';
import { readFolder, type FolderEntry } from './folder.ts';
import { ImportError, fail, type ImportIssue } from './issues.ts';
import { readZip } from './zip.ts';

export type { ImportIssue, ImportIssueCode } from './issues.ts';
export type { FolderEntry } from './folder.ts';

export interface ImportPreview {
  course: Course;
  stats: CourseStats;
  /** Images and audio referenced by the course. Nothing else is stored. */
  media: Map<string, ArchiveFile>;
  /** Size of everything the course uses, unpacked. */
  sizeBytes: number;
  source: CourseSource;
  /** SHA-256 of the .axo file (not available for folders). */
  sha256?: string;
  warnings: ImportIssue[];
}

export type ImportResult = { ok: true; preview: ImportPreview } | { ok: false; issues: ImportIssue[] };

/** Turns thrown import errors into a failed result; anything else is a real bug and is rethrown. */
async function capture(task: () => Promise<ImportResult>): Promise<ImportResult> {
  try {
    return await task();
  } catch (error) {
    if (error instanceof ImportError) return { ok: false, issues: [error.issue] };
    throw error;
  }
}

function buildPreview(archive: Archive, source: CourseSource, sha256?: string): ImportResult {
  const result = loadCourse(archive);
  if (!result.ok) return result;

  const warnings: ImportIssue[] = [];
  if (source.type !== 'bundled') {
    // Signatures come later; until then every external course is unverified.
    warnings.push({ code: 'unsigned' }, { code: 'unknown_source' });
  }
  warnings.push(...result.warnings);

  return {
    ok: true,
    preview: {
      course: result.course,
      stats: courseStats(result.course),
      media: result.media,
      sizeBytes: result.usedBytes,
      source,
      sha256,
      warnings
    }
  };
}

export function importCourseArchive(bytes: Uint8Array, source: CourseSource): Promise<ImportResult> {
  return capture(async () => buildPreview(readZip(bytes), source, await sha256Hex(bytes)));
}

/** A .axo file chosen by the user or dropped onto the page. */
export function importCourseFile(file: File): Promise<ImportResult> {
  return capture(async () => {
    // Check the size before reading anything into memory.
    if (file.size > LIMITS.archiveBytes) {
      fail('archive_too_large', { params: { max: LIMITS.archiveBytes / (1024 * 1024) } });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    return buildPreview(readZip(bytes), { type: 'file', name: file.name }, await sha256Hex(bytes));
  });
}

/** An unpacked course folder. */
export function importCourseFolder(entries: readonly FolderEntry[], name: string): Promise<ImportResult> {
  return capture(async () => buildPreview(await readFolder(entries), { type: 'folder', name }));
}

export function importCourseFromUrl(url: string, options: DownloadOptions = {}): Promise<ImportResult> {
  return capture(async () => {
    const download = await downloadCourse(url, options);
    return buildPreview(readZip(download.bytes), { type: 'url', url: download.url }, download.sha256);
  });
}

/** A course that ships with the app (see /courses). */
export function importBundledCourse(name: string, entries: readonly FolderEntry[]): Promise<ImportResult> {
  return capture(async () => buildPreview(await readFolder(entries), { type: 'bundled', name }));
}

function sameSource(a: CourseSource, b: CourseSource): boolean {
  if (a.type !== b.type) return false;
  return a.type === 'url' ? a.url === (b as typeof a).url : true;
}

/**
 * Extra notes when a course with the same ID is already installed:
 * update, downgrade, reinstall of the same version, or a different source.
 */
export function compareWithInstalled(
  preview: ImportPreview,
  installed: { course: Course; source: CourseSource } | undefined
): ImportIssue[] {
  if (!installed) return [];
  const from = installed.course.version;
  const to = preview.course.version;
  const order = compareVersions(to, from);

  const warnings: ImportIssue[] = [];
  if (order > 0) warnings.push({ code: 'update', params: { from, to } });
  else if (order < 0) warnings.push({ code: 'downgrade', params: { installed: from, version: to } });
  else warnings.push({ code: 'same_version', params: { version: to } });

  // Someone could publish a course with the ID of a popular course to replace it.
  if (!sameSource(preview.source, installed.source)) warnings.push({ code: 'different_source' });
  return warnings;
}
