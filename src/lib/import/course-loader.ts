/**
 * Assembles a course from the files of an archive and validates everything:
 * each file against its schema, the folder structure, unique IDs and every
 * reference (`teaches`, audio, images, unit and lesson lists).
 *
 * Problems are collected rather than stopping at the first one, so course
 * creators see all mistakes at once, each with its exact file and exercise.
 */
import type { z } from 'zod';
import { LIMITS } from '#lib/course/limits.ts';
import {
  GrammarSchema,
  LessonSchema,
  ManifestSchema,
  UnitSchema,
  VocabularySchema
} from '#lib/course/schema.ts';
import type { Course, Lesson, Unit } from '#lib/course/types.ts';
import type { Archive, ArchiveFile } from './archive.ts';
import { ImportError, IssueCollector, type ImportIssue, type ImportIssueCode } from './issues.ts';
import { parseJson } from './safe-json.ts';

export type LoadResult =
  | { ok: true; course: Course; media: Map<string, ArchiveFile>; usedBytes: number; warnings: ImportIssue[] }
  | { ok: false; issues: ImportIssue[] };

// ── Zod issues → import issues ───────────────────────────────────────────────

/** Codes the schema can put into an issue message as `axo:<code>`. */
const SCHEMA_CODES = new Set<ImportIssueCode>([
  'unsupported_format_version',
  'invalid_course_id',
  'invalid_id',
  'invalid_name',
  'invalid_language',
  'invalid_version',
  'invalid_level',
  'invalid_audio_path',
  'invalid_image_path',
  'html_not_allowed',
  'control_characters',
  'unknown_exercise_type',
  'duplicate_options',
  'answer_not_in_options',
  'answer_not_buildable',
  'duplicate_pairs',
  'blank_missing'
]);

type PathKey = string | number;

/** Reads the value at `path` in parsed JSON, or undefined if it doesn't exist. */
function valueAt(data: unknown, path: readonly PathKey[]): unknown {
  let current = data;
  for (const key of path) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
      return undefined;
    }
    current = (current as Record<PathKey, unknown>)[key];
  }
  return current;
}

/** Where in a file an issue is: exercise or entry number, and the field name. */
function locate(path: readonly PathKey[]): Pick<ImportIssue, 'exercise' | 'entry' | 'field'> {
  let rest = path;
  const location: Pick<ImportIssue, 'exercise' | 'entry' | 'field'> = {};
  if (path[0] === 'exercises' && typeof path[1] === 'number') {
    location.exercise = path[1] + 1;
    rest = path.slice(2);
  } else if (typeof path[0] === 'number') {
    location.entry = path[0] + 1;
    rest = path.slice(1);
  }
  const field = rest.filter((key) => typeof key === 'string').join('.');
  if (field) location.field = field;
  return location;
}

function fromZodIssue(issue: z.core.$ZodIssue, file: string, data: unknown): ImportIssue {
  const path = issue.path.filter((key): key is PathKey => typeof key !== 'symbol');
  const base = { file, ...locate(path) };

  if (issue.message.startsWith('axo:')) {
    const schemaCode = issue.message.slice(4) as ImportIssueCode;
    if (SCHEMA_CODES.has(schemaCode)) {
      const params: Record<string, string | number> = {};
      if (issue.code === 'custom' && issue.params) {
        for (const [key, value] of Object.entries(issue.params)) params[key] = String(value);
      }
      if (issue.code === 'invalid_union') {
        params.value = String(valueAt(data, path) ?? '');
        params.allowed = ('options' in issue ? (issue.options ?? []) : []).join(', ');
      }
      return { ...base, code: schemaCode, params };
    }
  }

  switch (issue.code) {
    case 'invalid_type':
      return valueAt(data, path) === undefined
        ? { ...base, code: 'missing_field' }
        : { ...base, code: 'wrong_type', params: { expected: issue.expected } };
    case 'too_big':
      return {
        ...base,
        code: issue.origin === 'string' ? 'too_long' : 'too_many',
        params: { max: Number(issue.maximum) }
      };
    case 'too_small':
      return issue.origin === 'string'
        ? { ...base, code: 'empty' }
        : { ...base, code: 'too_few', params: { min: Number(issue.minimum) } };
    case 'invalid_value':
      return { ...base, code: 'invalid_value', params: { allowed: issue.values.join(', ') } };
    default:
      return { ...base, code: 'invalid' };
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const byName = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

class CourseReader {
  readonly issues = new IssueCollector(LIMITS.issues);
  /** Files that are part of the course (everything else is reported as unused). */
  readonly used = new Set<string>();
  readonly #archive: Archive;

  constructor(archive: Archive) {
    this.#archive = archive;
  }

  has(path: string): boolean {
    return this.#archive.files.has(path);
  }

  get(path: string): ArchiveFile | undefined {
    return this.#archive.files.get(path);
  }

  paths(): IterableIterator<string> {
    return this.#archive.files.keys();
  }

  /** Parses and validates a JSON file. Returns undefined (and records issues) if it is invalid. */
  read<T>(path: string, schema: z.ZodType<T>): T | undefined {
    const file = this.#archive.files.get(path);
    if (!file) return undefined;
    this.used.add(path);

    let data: unknown;
    try {
      data = parseJson(file.bytes);
    } catch (error) {
      if (!(error instanceof ImportError)) throw error;
      this.issues.error({ ...error.issue, file: path });
      return undefined;
    }

    const result = schema.safeParse(data);
    if (result.success) return result.data;
    for (const issue of result.error.issues) this.issues.error(fromZodIssue(issue, path, data));
    return undefined;
  }

  /** Direct sub-folders of `folder` that contain at least one file. */
  subfolders(folder: string): Set<string> {
    const names = new Set<string>();
    for (const path of this.paths()) {
      if (!path.startsWith(folder)) continue;
      const rest = path.slice(folder.length).split('/');
      if (rest.length > 1 && rest[0]) names.add(rest[0]);
    }
    return names;
  }

  /** Names (without .json) of JSON files directly inside `folder`. */
  jsonFiles(folder: string): Set<string> {
    const names = new Set<string>();
    for (const path of this.paths()) {
      if (!path.startsWith(folder) || !path.endsWith('.json')) continue;
      const rest = path.slice(folder.length);
      if (!rest.includes('/')) names.add(rest.slice(0, -'.json'.length));
    }
    return names;
  }

  /**
   * The order of units or lessons: the explicit list if there is one, otherwise sorted by name.
   * Entries that exist but are missing from an explicit list are reported as warnings.
   */
  order(
    explicit: readonly string[] | undefined,
    found: Set<string>,
    warning: ImportIssueCode,
    file: string
  ): string[] {
    if (!explicit) return [...found].sort(byName);
    for (const name of [...found].sort(byName)) {
      if (!explicit.includes(name)) this.issues.warn({ code: warning, file, params: { name } });
    }
    return [...explicit];
  }
}

// ── Loading ──────────────────────────────────────────────────────────────────

function readUnit(reader: CourseReader, folder: string): Unit | undefined {
  const base = `units/${folder}/`;
  const unitPath = `${base}unit.json`;
  if (!reader.has(unitPath)) {
    reader.issues.error({ code: 'unit_file_missing', file: unitPath });
    return undefined;
  }

  const unitFile = reader.read(unitPath, UnitSchema);
  const vocabulary = reader.read(`${base}vocabulary.json`, VocabularySchema) ?? [];
  const grammar = reader.read(`${base}grammar.json`, GrammarSchema) ?? [];

  const lessonNames = reader.order(
    unitFile?.lessons,
    reader.jsonFiles(`${base}lessons/`),
    'unlisted_lesson',
    unitPath
  );
  if (lessonNames.length === 0) reader.issues.error({ code: 'no_lessons', file: unitPath });
  if (lessonNames.length > LIMITS.lessonsPerUnit) {
    reader.issues.error({ code: 'too_many_lessons', file: unitPath, params: { max: LIMITS.lessonsPerUnit } });
  }

  const lessons: Lesson[] = [];
  for (const name of lessonNames.slice(0, LIMITS.lessonsPerUnit)) {
    const lessonPath = `${base}lessons/${name}.json`;
    if (!reader.has(lessonPath)) {
      reader.issues.error({ code: 'lesson_missing', file: unitPath, params: { name } });
      continue;
    }
    const lesson = reader.read(lessonPath, LessonSchema);
    if (lesson) lessons.push({ ...lesson, file: name });
  }

  if (!unitFile) return undefined;
  const { lessons: _order, ...unit } = unitFile;
  return { ...unit, folder, vocabulary, grammar, lessons };
}

/** IDs must be unique: units in a course, lessons in a unit, words and grammar topics in a course. */
function checkUniqueIds(reader: CourseReader, units: readonly Unit[]): Set<string> {
  const duplicate = (id: string, file: string) =>
    reader.issues.error({ code: 'duplicate_id', file, params: { id } });

  const unitIds = new Set<string>();
  const itemIds = new Set<string>();
  for (const unit of units) {
    const base = `units/${unit.folder}/`;
    if (unitIds.has(unit.id)) duplicate(unit.id, `${base}unit.json`);
    unitIds.add(unit.id);

    const lessonIds = new Set<string>();
    for (const lesson of unit.lessons) {
      if (lessonIds.has(lesson.id)) duplicate(lesson.id, `${base}lessons/${lesson.file}.json`);
      lessonIds.add(lesson.id);
    }

    // Words and grammar topics share one namespace, because `teaches` can point to both.
    const items = [
      ...unit.vocabulary.map((item) => ({ id: item.id, file: `${base}vocabulary.json` })),
      ...unit.grammar.map((item) => ({ id: item.id, file: `${base}grammar.json` }))
    ];
    for (const item of items) {
      if (itemIds.has(item.id)) duplicate(item.id, item.file);
      itemIds.add(item.id);
    }
  }
  return itemIds;
}

/** Every reference must point to something that exists inside the course. */
function checkReferences(
  reader: CourseReader,
  course: Course,
  itemIds: ReadonlySet<string>
): Map<string, ArchiveFile> {
  const media = new Map<string, ArchiveFile>();
  const useMedia = (path: string | undefined, location: Omit<ImportIssue, 'code'>) => {
    if (path === undefined) return;
    const file = reader.get(path);
    if (!file) {
      reader.issues.error({ ...location, code: 'media_missing', params: { path } });
      return;
    }
    reader.used.add(path);
    media.set(path, file);
  };

  useMedia(course.icon, { file: 'manifest.json', field: 'icon' });

  for (const unit of course.units) {
    const base = `units/${unit.folder}/`;
    unit.vocabulary.forEach((item, index) => {
      const location = { file: `${base}vocabulary.json`, entry: index + 1 };
      useMedia(item.audio, { ...location, field: 'audio' });
      useMedia(item.image, { ...location, field: 'image' });
    });

    for (const lesson of unit.lessons) {
      const file = `${base}lessons/${lesson.file}.json`;
      lesson.exercises.forEach((exercise, index) => {
        const location = { file, exercise: index + 1 };
        for (const id of exercise.teaches ?? []) {
          if (!itemIds.has(id)) {
            reader.issues.error({ ...location, code: 'unknown_reference', field: 'teaches', params: { id } });
          }
        }
        if (exercise.type === 'listen') useMedia(exercise.audio, { ...location, field: 'audio' });
      });
    }
  }
  return media;
}

export function loadCourse(archive: Archive): LoadResult {
  const reader = new CourseReader(archive);
  const { issues } = reader;

  if (!reader.has('manifest.json')) {
    return { ok: false, issues: [{ code: 'manifest_missing' }] };
  }
  const manifest = reader.read('manifest.json', ManifestSchema);

  const unitFolders = reader.order(
    manifest?.units,
    reader.subfolders('units/'),
    'unlisted_unit',
    'manifest.json'
  );
  if (unitFolders.length === 0) issues.error({ code: 'no_units', file: 'manifest.json' });
  if (unitFolders.length > LIMITS.units) {
    issues.error({ code: 'too_many_units', file: 'manifest.json', params: { max: LIMITS.units } });
  }

  const existingFolders = reader.subfolders('units/');
  const units: Unit[] = [];
  for (const folder of unitFolders.slice(0, LIMITS.units)) {
    if (!existingFolders.has(folder)) {
      issues.error({ code: 'unit_missing', file: 'manifest.json', params: { name: folder } });
      continue;
    }
    const unit = readUnit(reader, folder);
    if (unit) units.push(unit);
  }

  if (!manifest || issues.hasErrors) return { ok: false, issues: issues.allErrors() };

  const { units: _order, ...courseInfo } = manifest;
  const course: Course = { ...courseInfo, units };
  const itemIds = checkUniqueIds(reader, units);
  const media = checkReferences(reader, course, itemIds);
  if (issues.hasErrors) return { ok: false, issues: issues.allErrors() };

  let usedBytes = 0;
  let unused = 0;
  for (const path of reader.paths()) {
    if (reader.used.has(path)) usedBytes += reader.get(path)?.bytes.length ?? 0;
    else unused++;
  }
  if (unused > 0) issues.warn({ code: 'unused_files', params: { count: unused } });
  if (archive.ignoredFiles > 0) {
    issues.warn({ code: 'ignored_system_files', params: { count: archive.ignoredFiles } });
  }

  return { ok: true, course, media, usedBytes, warnings: issues.warnings };
}
