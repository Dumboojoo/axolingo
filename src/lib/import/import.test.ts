/**
 * The import layer against valid, broken and deliberately malicious courses.
 * Every malicious course must be rejected cleanly, with a precise reason.
 */
import { strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { compareWithInstalled, importCourseArchive, importCourseFolder, importCourseFromUrl } from './index.ts';
import type { ImportIssue, ImportResult } from './index.ts';
import { MP3, PNG, folder, validCourse, zip, type FileTree } from './test-helpers.ts';

const source = { type: 'file', name: 'test.axo' } as const;

function importZip(tree: FileTree, level?: 0 | 6 | 9): Promise<ImportResult> {
  return importCourseArchive(zip(tree, level), source);
}

/** Imports a course that must fail and returns its issues. */
async function issuesOf(result: Promise<ImportResult>): Promise<ImportIssue[]> {
  const outcome = await result;
  if (outcome.ok) throw new Error('expected the import to fail');
  return outcome.issues;
}

async function firstIssue(result: Promise<ImportResult>): Promise<ImportIssue> {
  const [issue] = await issuesOf(result);
  if (!issue) throw new Error('expected at least one issue');
  return issue;
}

function withFile(path: string, content: unknown): FileTree {
  return { ...validCourse(), [path]: content };
}

const LESSON = 'units/01-basics/lessons/01-hello.json';

describe('valid courses', () => {
  it('imports a complete course', async () => {
    const result = await importZip(validCourse());
    if (!result.ok) throw new Error(JSON.stringify(result.issues));

    const { course, stats, media, warnings } = result.preview;
    expect(course.id).toBe('test.course');
    expect(stats).toEqual({ units: 1, lessons: 1, exercises: 3, vocabulary: 2, grammar: 1 });
    expect([...media.keys()].sort()).toEqual(['audio/hola.mp3', 'images/agua.png']);
    expect(result.preview.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(warnings.map((w) => w.code)).toEqual(['unsigned', 'unknown_source']);
  });

  it('accepts a zipped course folder (one top folder around everything)', async () => {
    const nested = Object.fromEntries(
      Object.entries(validCourse()).map(([path, content]) => [`my-course/${path}`, content])
    );
    expect((await importZip(nested)).ok).toBe(true);
  });

  it('accepts stored (uncompressed) archives and Windows backslash paths', async () => {
    const tree = validCourse();
    const lesson = tree[LESSON];
    delete tree[LESSON];
    tree['units\\01-basics\\lessons\\01-hello.json'] = lesson;
    expect((await importZip(tree, 0)).ok).toBe(true);
  });

  it('accepts an unpacked folder', async () => {
    const entries = folder(
      Object.fromEntries(Object.entries(validCourse()).map(([p, c]) => [`course/${p}`, c]))
    );
    expect((await importCourseFolder(entries, 'course')).ok).toBe(true);
  });

  it('drops unknown fields', async () => {
    const tree = validCourse();
    tree['manifest.json'] = { ...(tree['manifest.json'] as object), tracking: 'https://evil.example' };
    const result = await importZip(tree);
    expect(result.ok && 'tracking' in result.preview.course).toBe(false);
  });

  it('orders units and lessons by name when no list is given', async () => {
    const tree = validCourse();
    tree['units/10-later/unit.json'] = { id: 'later', title: 'Later' };
    tree['units/10-later/lessons/01-a.json'] = tree[LESSON];
    tree['units/02-next/unit.json'] = { id: 'next', title: 'Next' };
    tree['units/02-next/lessons/01-a.json'] = tree[LESSON];
    const result = await importZip(tree);
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    expect(result.preview.course.units.map((u) => u.folder)).toEqual(['01-basics', '02-next', '10-later']);
  });

  it('ignores system files but warns about unused files', async () => {
    const result = await importZip({
      ...validCourse(),
      '.DS_Store': 'junk',
      '__MACOSX/manifest.json': 'junk',
      'images/unused.png': PNG
    });
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    const codes = result.preview.warnings.map((w) => w.code);
    expect(codes).toContain('unused_files');
    expect(codes).toContain('ignored_system_files');
    expect(result.preview.media.has('images/unused.png')).toBe(false);
  });
});

describe('malicious archives', () => {
  it.each([
    ['../evil.json', 'unsafe_path'],
    ['units/../../evil.json', 'unsafe_path'],
    ['..\\..\\Windows\\evil.json', 'unsafe_path'],
    ['/etc/passwd.json', 'unsafe_path'],
    ['C:/Windows/evil.json', 'unsafe_path'],
    ['units//x.json', 'unsafe_path'],
    ['units/a b.json', 'invalid_file_name'],
    ['units/file.json:stream', 'invalid_file_name'],
    [`${'a/'.repeat(10)}x.json`, 'path_too_long']
  ])('rejects the path %s (zip slip)', async (path, code) => {
    expect((await firstIssue(importZip(withFile(path, '{}')))).code).toBe(code);
  });

  it.each(['evil.js', 'page.html', 'style.css', 'images/logo.svg', 'run.exe', 'noextension'])(
    'rejects the file type of %s',
    async (path) => {
      expect((await firstIssue(importZip(withFile(path, 'x')))).code).toBe('file_type_not_allowed');
    }
  );

  it('rejects a file whose content does not match its extension (magic bytes)', async () => {
    const issue = await firstIssue(importZip(withFile('images/agua.png', '<script>alert(1)</script>')));
    expect(issue).toMatchObject({ code: 'file_content_mismatch', file: 'images/agua.png' });
  });

  it('rejects a zip bomb (many files that unpack to far more than the archive size)', async () => {
    const tree = validCourse();
    const zeros = new Uint8Array(1.5 * 1024 * 1024);
    for (let i = 0; i < 12; i++) tree[`units/01-basics/filler-${i}.json`] = zeros;
    expect((await firstIssue(importZip(tree, 9))).code).toBe('suspicious_compression');
  });

  it('counts the data of ignored files, so bombs cannot hide in them', async () => {
    const tree = { ...validCourse(), '.hidden/bomb.json': new Uint8Array(12 * 1024 * 1024) };
    expect((await firstIssue(importZip(tree, 9))).code).toBe('suspicious_compression');
  });

  it('rejects a single file that is too large', async () => {
    const huge = new Uint8Array(2 * 1024 * 1024 + 1).fill(0x20);
    const issue = await firstIssue(importZip(withFile('units/01-basics/vocabulary.json', huge), 0));
    expect(issue).toMatchObject({ code: 'file_too_large', file: 'units/01-basics/vocabulary.json' });
  });

  it('rejects too many files', async () => {
    const tree = validCourse();
    for (let i = 0; i < 5000; i++) tree[`images/p${i}.png`] = PNG;
    expect((await firstIssue(importZip(tree, 0))).code).toBe('too_many_files');
  });

  it('rejects files that differ only in upper/lower case', async () => {
    const issue = await firstIssue(importZip(withFile('Manifest.json', '{}')));
    expect(issue.code).toBe('duplicate_file');
  });

  it('rejects something that is not a zip file', async () => {
    const issue = await firstIssue(importCourseArchive(strToU8('just text'), source));
    expect(issue.code).toBe('not_a_course_file');
  });

  it('rejects a truncated archive', async () => {
    const bytes = zip(validCourse());
    const issue = await firstIssue(importCourseArchive(bytes.slice(0, bytes.length / 2), source));
    expect(issue.code).toBe('corrupt_archive');
  });
});

describe('broken or malicious content', () => {
  it('rejects scripts in texts', async () => {
    const lesson = {
      id: 'hello',
      title: 'Hello',
      exercises: [{ type: 'translate', prompt: '<script>alert("hi")</script>', answers: ['x'] }]
    };
    const issue = await firstIssue(importZip(withFile(LESSON, lesson)));
    expect(issue).toMatchObject({ code: 'html_not_allowed', file: LESSON, exercise: 1, field: 'prompt' });
  });

  it.each(['<img src=x onerror=alert(1)>', '</b>', '<!-- hidden -->', 'Tab\u0007bell'])(
    'rejects markup or control characters: %s',
    async (title) => {
      const issue = await firstIssue(importZip(withFile('units/01-basics/unit.json', { id: 'basics', title })));
      expect(['html_not_allowed', 'control_characters']).toContain(issue.code);
    }
  );

  it('rejects broken JSON and names the file', async () => {
    const issue = await firstIssue(importZip(withFile(LESSON, '{ "id": "hello", ')));
    expect(issue).toMatchObject({ code: 'invalid_json', file: LESSON });
  });

  it('rejects extremely nested JSON before parsing it', async () => {
    const deep = '['.repeat(10_000) + ']'.repeat(10_000);
    const issue = await firstIssue(importZip(withFile(LESSON, deep)));
    expect(issue).toMatchObject({ code: 'json_too_deep', file: LESSON });
  });

  it('rejects files that are not UTF-8', async () => {
    const issue = await firstIssue(importZip(withFile(LESSON, new Uint8Array([0x7b, 0xff, 0xfe, 0x7d]))));
    expect(issue).toMatchObject({ code: 'not_utf8', file: LESSON });
  });

  it('reports the exact exercise and field of a missing field', async () => {
    const tree = validCourse();
    const lesson = structuredClone(tree[LESSON]) as { exercises: Record<string, unknown>[] };
    delete lesson.exercises[1]!.answers;
    tree[LESSON] = lesson;
    expect(await firstIssue(importZip(tree))).toMatchObject({
      code: 'missing_field',
      file: LESSON,
      exercise: 2,
      field: 'answers'
    });
  });

  it('reports all problems at once', async () => {
    const lesson = {
      id: 'Hello World',
      title: '',
      exercises: [{ type: 'dance' }, { type: 'choice', prompt: 'x', options: ['a', 'a'], answer: 'b' }]
    };
    const codes = (await issuesOf(importZip(withFile(LESSON, lesson)))).map((i) => i.code);
    expect(codes).toEqual(
      expect.arrayContaining(['invalid_id', 'empty', 'unknown_exercise_type', 'duplicate_options', 'answer_not_in_options'])
    );
  });

  it('rejects references to words that do not exist', async () => {
    const lesson = {
      id: 'hello',
      title: 'Hello',
      exercises: [{ type: 'translate', prompt: 'x', answers: ['y'], teaches: ['hola', 'nope'] }]
    };
    expect(await firstIssue(importZip(withFile(LESSON, lesson)))).toMatchObject({
      code: 'unknown_reference',
      file: LESSON,
      exercise: 1,
      params: { id: 'nope' }
    });
  });

  it('rejects references to missing audio files', async () => {
    const tree = validCourse();
    delete tree['audio/hola.mp3'];
    const issues = await issuesOf(importZip(tree));
    expect(issues.every((i) => i.code === 'media_missing')).toBe(true);
    expect(issues).toHaveLength(2); // vocabulary entry and listen exercise
  });

  it('rejects external URLs instead of course files', async () => {
    const vocabulary = [{ id: 'hola', target: 'hola', source: 'hallo', audio: 'https://evil.example/x.mp3' }];
    const issue = await firstIssue(importZip(withFile('units/01-basics/vocabulary.json', vocabulary)));
    expect(issue).toMatchObject({ code: 'invalid_audio_path', entry: 1, field: 'audio' });
  });

  it('rejects units listed in the manifest that do not exist', async () => {
    const tree = validCourse();
    tree['manifest.json'] = { ...(tree['manifest.json'] as object), units: ['01-basics', '02-missing'] };
    expect(await firstIssue(importZip(tree))).toMatchObject({
      code: 'unit_missing',
      params: { name: '02-missing' }
    });
  });

  it('rejects duplicate IDs across units', async () => {
    const tree = validCourse();
    tree['units/02-more/unit.json'] = { id: 'more', title: 'More' };
    tree['units/02-more/vocabulary.json'] = [{ id: 'hola', target: 'hola', source: 'hallo' }];
    tree['units/02-more/lessons/01-x.json'] = tree[LESSON];
    expect(await firstIssue(importZip(tree))).toMatchObject({
      code: 'duplicate_id',
      file: 'units/02-more/vocabulary.json'
    });
  });

  it('rejects an invalid course id', async () => {
    const tree = validCourse();
    tree['manifest.json'] = { ...(tree['manifest.json'] as object), id: '../Other Course' };
    expect((await firstIssue(importZip(tree))).code).toBe('invalid_course_id');
  });

  it('rejects a course without manifest', async () => {
    const tree = validCourse();
    delete tree['manifest.json'];
    expect((await firstIssue(importZip(tree))).code).toBe('manifest_missing');
  });
});

describe('downloads', () => {
  const bytes = zip(validCourse());
  const serve = (body: Uint8Array, headers: Record<string, string> = {}) =>
    (async () => new Response(body as Uint8Array<ArrayBuffer>, { status: 200, headers })) as typeof fetch;

  it('imports a course from an HTTPS address', async () => {
    const result = await importCourseFromUrl('https://example.com/course.axo', { fetch: serve(bytes) });
    expect(result.ok && result.preview.source).toEqual({ type: 'url', url: 'https://example.com/course.axo' });
  });

  it('only allows HTTPS', async () => {
    const issue = await firstIssue(importCourseFromUrl('http://example.com/course.axo', { fetch: serve(bytes) }));
    expect(issue.code).toBe('https_only');
  });

  it('rejects addresses that are not web addresses', async () => {
    for (const url of ['not a url', 'https://user:pass@example.com/x.axo']) {
      expect((await firstIssue(importCourseFromUrl(url, { fetch: serve(bytes) }))).code).toBe('invalid_url');
    }
    const fileUrl = await firstIssue(importCourseFromUrl('file:///C:/course.axo', { fetch: serve(bytes) }));
    expect(fileUrl.code).toBe('https_only');
  });

  it('rejects a download with the wrong checksum', async () => {
    const issue = await firstIssue(
      importCourseFromUrl('https://example.com/course.axo', { fetch: serve(bytes), expectedSha256: '0'.repeat(64) })
    );
    expect(issue.code).toBe('checksum_mismatch');
  });

  it('accepts a download with the right checksum', async () => {
    const first = await importCourseFromUrl('https://example.com/c.axo', { fetch: serve(bytes) });
    if (!first.ok) throw new Error('unexpected failure');
    const second = await importCourseFromUrl('https://example.com/c.axo', {
      fetch: serve(bytes),
      expectedSha256: first.preview.sha256
    });
    expect(second.ok).toBe(true);
  });

  it('rejects downloads that announce a size above the limit', async () => {
    const fetchHuge = serve(bytes, { 'content-length': String(51 * 1024 * 1024) });
    const issue = await firstIssue(importCourseFromUrl('https://example.com/c.axo', { fetch: fetchHuge }));
    expect(issue.code).toBe('archive_too_large');
  });

  it('turns GitHub file pages into raw download links', async () => {
    let requested = '';
    const capture = (async (input: URL | RequestInfo) => {
      requested = String(input);
      return new Response(bytes as Uint8Array<ArrayBuffer>);
    }) as typeof fetch;
    await importCourseFromUrl('https://github.com/someone/courses/blob/main/spanish.axo', { fetch: capture });
    expect(requested).toBe('https://raw.githubusercontent.com/someone/courses/main/spanish.axo');
  });

  it('reports network errors', async () => {
    const offline = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    expect((await firstIssue(importCourseFromUrl('https://example.com/c.axo', { fetch: offline }))).code).toBe(
      'network_error'
    );
  });
});

describe('compareWithInstalled', () => {
  async function preview(version: string) {
    const tree = validCourse();
    tree['manifest.json'] = { ...(tree['manifest.json'] as object), version };
    const result = await importZip(tree);
    if (!result.ok) throw new Error('unexpected failure');
    return result.preview;
  }

  it('detects updates, downgrades and reinstalls', async () => {
    const installed = (await preview('1.2.0'));
    const codes = async (version: string) =>
      compareWithInstalled(await preview(version), installed).map((w) => w.code);
    expect(await codes('1.10.0')).toEqual(['update']);
    expect(await codes('1.1.9')).toEqual(['downgrade']);
    expect(await codes('1.2.0')).toEqual(['same_version']);
  });

  it('warns when an update comes from a different source', async () => {
    const installed = { ...(await preview('1.0.0')), source: { type: 'url', url: 'https://a.example/c.axo' } as const };
    const codes = compareWithInstalled(await preview('1.1.0'), installed).map((w) => w.code);
    expect(codes).toEqual(['update', 'different_source']);
  });

  it('adds nothing for a new course', async () => {
    expect(compareWithInstalled(await preview('1.0.0'), undefined)).toEqual([]);
  });
});

describe('the media fixtures', () => {
  it('are recognised by their magic bytes', async () => {
    const tree = { ...validCourse(), 'images/agua.png': MP3 };
    expect((await firstIssue(importZip(tree))).code).toBe('file_content_mismatch');
  });
});
