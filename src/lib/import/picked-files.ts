/**
 * Turns what the user picked or dropped into input for the import layer:
 * a single .axo file, or the files of a course folder.
 */
import { LIMITS } from '#lib/course/limits.ts';
import type { FolderEntry } from './folder.ts';
import { fail } from './issues.ts';

export type PickedCourse =
  | { kind: 'file'; file: File }
  | { kind: 'folder'; name: string; entries: FolderEntry[] };

/** Files from `<input type="file" webkitdirectory>`. */
export function fromFolderInput(files: FileList): PickedCourse {
  const entries = Array.from(files, (file) => ({ path: file.webkitRelativePath || file.name, file }));
  const name = entries[0]?.path.split('/')[0] ?? '';
  return { kind: 'folder', name, entries };
}

/** Upper bound for files read from a dropped folder, before the import layer's own checks. */
const MAX_DROPPED_FILES = LIMITS.files * 2;

function readDirectory(directory: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = directory.createReader();
  const all: FileSystemEntry[] = [];
  // readEntries returns results in batches; call it until it returns an empty batch.
  return new Promise((resolve, reject) => {
    const next = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) return resolve(all);
        all.push(...batch);
        if (all.length > MAX_DROPPED_FILES) return reject(new Error('too many files'));
        next();
      }, reject);
    next();
  });
}

async function collectFiles(directory: FileSystemDirectoryEntry, entries: FolderEntry[]): Promise<void> {
  for (const entry of await readDirectory(directory)) {
    if (entries.length > MAX_DROPPED_FILES) fail('too_many_files', { params: { max: LIMITS.files } });
    if (entry.isDirectory) {
      await collectFiles(entry as FileSystemDirectoryEntry, entries);
    } else if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject)
      );
      // fullPath starts with "/", e.g. "/spanish-a1/manifest.json"
      entries.push({ path: entry.fullPath.replace(/^\/+/, ''), file });
    }
  }
}

/** A dropped .axo file or course folder, or undefined if nothing usable was dropped. */
export async function fromDrop(data: DataTransfer): Promise<PickedCourse | undefined> {
  const item = data.items[0];
  const entry = item?.webkitGetAsEntry?.();
  if (entry?.isDirectory) {
    const entries: FolderEntry[] = [];
    try {
      await collectFiles(entry as FileSystemDirectoryEntry, entries);
    } catch (error) {
      if (error instanceof Error && error.message === 'too many files') {
        fail('too_many_files', { params: { max: LIMITS.files } });
      }
      throw error;
    }
    return { kind: 'folder', name: entry.name, entries };
  }
  const file = data.files[0];
  return file ? { kind: 'file', file } : undefined;
}
