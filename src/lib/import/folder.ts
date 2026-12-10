/**
 * Reads an unpacked course folder (chosen with a folder picker or dropped onto
 * the page). Useful for course creators: no zipping needed while working on a course.
 * The same rules apply as for .axo files.
 */
import { LIMITS } from '#lib/course/limits.ts';
import { ArchiveBuilder, type Archive } from './archive.ts';
import { fail } from './issues.ts';

export interface FolderEntry {
  /** Path relative to the chosen folder, e.g. `spanish-a1/units/01-greetings/unit.json`. */
  path: string;
  file: Blob;
}

export async function readFolder(entries: readonly FolderEntry[]): Promise<Archive> {
  if (entries.length === 0) fail('empty_import');
  const builder = new ArchiveBuilder();

  // First check all paths and sizes, so nothing is read from a folder that breaks the rules.
  const accepted = [];
  let declaredTotal = 0;
  for (const entry of entries) {
    const pending = builder.begin(entry.path, entry.file.size);
    if (!pending) continue;
    declaredTotal += entry.file.size;
    accepted.push({ pending, file: entry.file });
  }
  if (declaredTotal > LIMITS.unpackedBytes) {
    fail('unpacked_too_large', { params: { max: LIMITS.unpackedBytes / (1024 * 1024) } });
  }

  for (const { pending, file } of accepted) {
    pending.push(new Uint8Array(await file.arrayBuffer()));
    pending.finish();
  }
  return builder.build();
}
