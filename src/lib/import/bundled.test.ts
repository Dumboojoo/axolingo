/**
 * The courses in /courses must always pass the import layer, both as a bundled
 * folder and packed as an .axo file.
 */
import { describe, expect, it } from 'vitest';
import { BUNDLED_COURSES, importBundled } from './bundled.ts';
import { importCourseArchive } from './index.ts';
import { zip } from './test-helpers.ts';

const rawFiles = import.meta.glob<string>('/courses/*/**/*.json', {
  query: '?raw',
  import: 'default',
  eager: true
});

describe('bundled courses', () => {
  it('include the Spanish example course', () => {
    expect(BUNDLED_COURSES).toContain('spanish-a1');
  });

  it.each(BUNDLED_COURSES)('%s is valid', async (name) => {
    const result = await importBundled(name);
    if (!result.ok) throw new Error(JSON.stringify(result.issues, null, 2));
    expect(result.preview.warnings).toEqual([]);
  });

  it.each(BUNDLED_COURSES)('%s is valid as an .axo file', async (name) => {
    const prefix = `/courses/${name}/`;
    const tree = Object.fromEntries(
      Object.entries(rawFiles)
        .filter(([path]) => path.startsWith(prefix))
        .map(([path, text]) => [path.slice(prefix.length), text])
    );
    const result = await importCourseArchive(zip(tree), { type: 'file', name: `${name}.axo` });
    if (!result.ok) throw new Error(JSON.stringify(result.issues, null, 2));
  });

  it('the Spanish course has at least 3 units with lessons', async () => {
    const result = await importBundled('spanish-a1');
    if (!result.ok) throw new Error('import failed');
    expect(result.preview.stats.units).toBeGreaterThanOrEqual(3);
    for (const unit of result.preview.course.units) expect(unit.lessons.length).toBeGreaterThan(0);
  });
});
