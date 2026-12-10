/**
 * Courses that ship with the app, from the /courses folder of this repository.
 *
 * Vite bundles their files at build time (JSON as text, images/audio as URLs),
 * and they are installed through the same import layer as any other course.
 */
import { importBundledCourse, type FolderEntry, type ImportResult } from './index.ts';

const jsonFiles = import.meta.glob<string>('/courses/*/**/*.json', {
  query: '?raw',
  import: 'default'
});
const mediaFiles = import.meta.glob<string>('/courses/*/**/*.{png,jpg,jpeg,webp,mp3,ogg}', {
  query: '?url',
  import: 'default'
});

const PREFIX = '/courses/';

/** Folder names of the bundled courses, e.g. `spanish-a1`. */
export const BUNDLED_COURSES: readonly string[] = [
  ...new Set(
    Object.keys(jsonFiles)
      .filter((path) => path.endsWith('/manifest.json'))
      .map((path) => path.slice(PREFIX.length).split('/')[0] ?? '')
  )
];

async function entriesFor(name: string): Promise<FolderEntry[]> {
  const folder = `${PREFIX}${name}/`;
  const entries: FolderEntry[] = [];

  for (const [path, load] of Object.entries(jsonFiles)) {
    if (path.startsWith(folder)) {
      entries.push({ path: path.slice(PREFIX.length), file: new Blob([await load()]) });
    }
  }
  for (const [path, load] of Object.entries(mediaFiles)) {
    if (path.startsWith(folder)) {
      const response = await fetch(await load());
      entries.push({ path: path.slice(PREFIX.length), file: await response.blob() });
    }
  }
  return entries;
}

export async function importBundled(name: string): Promise<ImportResult> {
  return importBundledCourse(name, await entriesFor(name));
}
