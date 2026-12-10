/**
 * Problems found while importing a course.
 *
 * The import layer never produces display text. It reports codes; the UI turns
 * each code into a translated message via the key `import.issue.<code>`.
 */

export type ImportIssueCode =
  // Archive and files
  | 'not_a_course_file'
  | 'empty_import'
  | 'archive_too_large'
  | 'unpacked_too_large'
  | 'suspicious_compression'
  | 'too_many_files'
  | 'file_too_large'
  | 'unsafe_path'
  | 'path_too_long'
  | 'invalid_file_name'
  | 'duplicate_file'
  | 'file_type_not_allowed'
  | 'file_content_mismatch'
  | 'unsupported_compression'
  | 'corrupt_archive'
  | 'read_failed'
  // JSON
  | 'not_utf8'
  | 'json_too_deep'
  | 'invalid_json'
  // Course structure
  | 'manifest_missing'
  | 'no_units'
  | 'too_many_units'
  | 'unit_missing'
  | 'unit_file_missing'
  | 'no_lessons'
  | 'too_many_lessons'
  | 'lesson_missing'
  | 'duplicate_id'
  | 'unknown_reference'
  | 'media_missing'
  // Field validation (see src/lib/course/schema.ts)
  | 'missing_field'
  | 'wrong_type'
  | 'too_long'
  | 'too_many'
  | 'empty'
  | 'too_few'
  | 'invalid_value'
  | 'invalid'
  | 'unsupported_format_version'
  | 'invalid_course_id'
  | 'invalid_id'
  | 'invalid_name'
  | 'invalid_language'
  | 'invalid_version'
  | 'invalid_level'
  | 'invalid_audio_path'
  | 'invalid_image_path'
  | 'html_not_allowed'
  | 'control_characters'
  | 'unknown_exercise_type'
  | 'duplicate_options'
  | 'answer_not_in_options'
  | 'answer_not_buildable'
  | 'duplicate_pairs'
  | 'blank_missing'
  // Download
  | 'invalid_url'
  | 'https_only'
  | 'network_error'
  | 'download_failed'
  | 'checksum_mismatch'
  // Summary
  | 'too_many_issues'
  // Warnings
  | 'unsigned'
  | 'unknown_source'
  | 'unused_files'
  | 'ignored_system_files'
  | 'unlisted_unit'
  | 'unlisted_lesson'
  | 'update'
  | 'downgrade'
  | 'same_version'
  | 'different_source';

export type IssueParams = Record<string, string | number>;

export interface ImportIssue {
  code: ImportIssueCode;
  /** Path of the affected file inside the course, e.g. `units/02-food/lessons/01-fruit.json`. */
  file?: string;
  /** 1-based number of the affected exercise in a lesson file. */
  exercise?: number;
  /** 1-based number of the affected entry in vocabulary.json or grammar.json. */
  entry?: number;
  /** Name of the affected field, e.g. `answers`. */
  field?: string;
  params?: IssueParams;
}

/** A problem that stops the import immediately (e.g. a zip bomb or an unsafe path). */
export class ImportError extends Error {
  readonly issue: ImportIssue;

  constructor(issue: ImportIssue) {
    super(`Import failed: ${issue.code}${issue.file ? ` (${issue.file})` : ''}`);
    this.name = 'ImportError';
    this.issue = issue;
  }
}

export function fail(code: ImportIssueCode, details: Omit<ImportIssue, 'code'> = {}): never {
  throw new ImportError({ code, ...details });
}

/** Collects problems that don't stop the import right away, so authors see all of them at once. */
export class IssueCollector {
  readonly errors: ImportIssue[] = [];
  readonly warnings: ImportIssue[] = [];
  #overflow = 0;
  readonly #max: number;

  constructor(max: number) {
    this.#max = max;
  }

  error(issue: ImportIssue): void {
    if (this.errors.length < this.#max) this.errors.push(issue);
    else this.#overflow++;
  }

  warn(issue: ImportIssue): void {
    this.warnings.push(issue);
  }

  get hasErrors(): boolean {
    return this.errors.length > 0;
  }

  /** All errors, plus a summary line if some were cut off. */
  allErrors(): ImportIssue[] {
    return this.#overflow > 0
      ? [...this.errors, { code: 'too_many_issues', params: { count: this.#overflow } }]
      : this.errors;
  }
}
