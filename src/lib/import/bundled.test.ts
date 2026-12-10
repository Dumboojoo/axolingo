/**
 * The courses in /courses must always pass the import layer, both as a bundled
 * folder and packed as an .axo file.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BUNDLED_COURSES, importBundled } from './bundled.ts';
import { importCourseArchive } from './index.ts';
import { zip, type FileTree } from './test-helpers.ts';

const ROOT = process.cwd();

// In the app, bundled images and audio are fetched from the web server.
// In Node there is no server, so the test reads them from disk.
beforeAll(() => {
  vi.stubGlobal('fetch', async (url: string) => {
    const path = new URL(url, 'http://localhost').pathname;
    return new Response(readFileSync(join(ROOT, decodeURIComponent(path))));
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
});

function readTree(folder: string): FileTree {
  const tree: FileTree = {};
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else tree[relative(folder, path).split(sep).join('/')] = new Uint8Array(readFileSync(path));
    }
  };
  walk(folder);
  return tree;
}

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
    const tree = readTree(join(ROOT, 'courses', name));
    const result = await importCourseArchive(zip(tree), { type: 'file', name: `${name}.axo` });
    if (!result.ok) throw new Error(JSON.stringify(result.issues, null, 2));
  });

  it('the Spanish course has at least 3 units with lessons and its icon', async () => {
    const result = await importBundled('spanish-a1');
    if (!result.ok) throw new Error('import failed');
    expect(result.preview.stats.units).toBeGreaterThanOrEqual(3);
    for (const unit of result.preview.course.units) expect(unit.lessons.length).toBeGreaterThan(0);
    expect(result.preview.media.get('images/icon.webp')?.mime).toBe('image/webp');
  });
});
