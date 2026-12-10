/** Small text helpers shared by the course components and pages. */
import type { Course, CourseSource } from '#lib/course/types.ts';
import { languageName, t } from '#lib/i18n/index.ts';

/** e.g. "Deutsch → Spanisch" */
export function languagePair(course: Pick<Course, 'source_language' | 'target_language'>): string {
  return t('course.languages', {
    from: languageName(course.source_language),
    to: languageName(course.target_language)
  });
}

/** Where a course came from, e.g. "Datei: spanisch.axo". */
export function sourceText(source: CourseSource): string {
  switch (source.type) {
    case 'file':
      return t('course.source.file', { name: source.name });
    case 'folder':
      return t('course.source.folder', { name: source.name });
    case 'url':
      return t('course.source.url', { url: source.url });
    case 'bundled':
      return t('course.source.bundled');
  }
}
