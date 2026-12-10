/**
 * TypeScript types of the course format.
 *
 * The file types come straight from the zod schemas (`z.infer`), so they can
 * never drift apart. `Course`, `Unit` and `Lesson` are the assembled model the
 * app works with after a successful import: all files of a course combined,
 * units and lessons in their final order.
 */
import type { z } from 'zod';
import type {
  ExerciseSchema,
  GrammarItemSchema,
  LessonSchema,
  ManifestSchema,
  UnitSchema,
  VocabularyItemSchema
} from './schema.ts';

export type Manifest = z.infer<typeof ManifestSchema>;
export type UnitFile = z.infer<typeof UnitSchema>;
export type LessonFile = z.infer<typeof LessonSchema>;
export type VocabularyItem = z.infer<typeof VocabularyItemSchema>;
export type GrammarItem = z.infer<typeof GrammarItemSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;
export type ExerciseType = Exercise['type'];

export interface Lesson extends LessonFile {
  /** File name without .json, e.g. `01-saying-hello`. */
  file: string;
}

export interface Unit extends Omit<UnitFile, 'lessons'> {
  /** Folder name, e.g. `01-greetings`. */
  folder: string;
  vocabulary: VocabularyItem[];
  grammar: GrammarItem[];
  lessons: Lesson[];
}

export interface Course extends Omit<Manifest, 'units'> {
  units: Unit[];
}

export interface CourseStats {
  units: number;
  lessons: number;
  exercises: number;
  vocabulary: number;
  grammar: number;
}

export function courseStats(course: Course): CourseStats {
  const stats: CourseStats = { units: 0, lessons: 0, exercises: 0, vocabulary: 0, grammar: 0 };
  for (const unit of course.units) {
    stats.units++;
    stats.lessons += unit.lessons.length;
    stats.vocabulary += unit.vocabulary.length;
    stats.grammar += unit.grammar.length;
    for (const lesson of unit.lessons) stats.exercises += lesson.exercises.length;
  }
  return stats;
}

/** Where a course was imported from. Shown in the import report and used for updates. */
export type CourseSource =
  | { type: 'file'; name: string }
  | { type: 'folder'; name: string }
  | { type: 'url'; url: string }
  | { type: 'bundled'; name: string };
