/**
 * Collects the files of a course, whatever they come from (zip, folder, bundled),
 * and enforces the same rules for all of them:
 * safe paths, allowed file types, matching content, no duplicates, size limits.
 *
 * Sizes are counted while data comes in, never taken from file headers, which
 * an attacker can fake. As soon as a limit is exceeded, the import stops.
 */
import { LIMITS } from '#lib/course/limits.ts';
import { extensionOf, fileTypeFor, type FileKind } from './file-types.ts';
import { fail } from './issues.ts';
import { checkPath } from './paths.ts';

export interface ArchiveFile {
  path: string;
  kind: FileKind;
  mime: string;
  bytes: Uint8Array;
}

export interface Archive {
  files: ReadonlyMap<string, ArchiveFile>;
  /** Hidden files and OS clutter that were skipped. */
  ignoredFiles: number;
}

const MB = 1024 * 1024;
const toMb = (bytes: number) => Math.round(bytes / MB);

/** A file whose data is still arriving. */
export class PendingFile {
  readonly #builder: ArchiveBuilder;
  readonly #path: string;
  readonly #kind: FileKind;
  readonly #mime: string;
  readonly #maxBytes: number;
  readonly #chunks: Uint8Array[] = [];
  #size = 0;

  constructor(builder: ArchiveBuilder, path: string, kind: FileKind, mime: string, maxBytes: number) {
    this.#builder = builder;
    this.#path = path;
    this.#kind = kind;
    this.#mime = mime;
    this.#maxBytes = maxBytes;
  }

  push(chunk: Uint8Array): void {
    this.#size += chunk.length;
    if (this.#size > this.#maxBytes) {
      fail('file_too_large', { file: this.#path, params: { max: toMb(this.#maxBytes) } });
    }
    this.#builder.countBytes(chunk.length);
    this.#chunks.push(chunk);
  }

  finish(): void {
    const bytes = new Uint8Array(this.#size);
    let offset = 0;
    for (const chunk of this.#chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    this.#builder.addFile({ path: this.#path, kind: this.#kind, mime: this.#mime, bytes });
  }
}

export class ArchiveBuilder {
  readonly #files = new Map<string, ArchiveFile>();
  readonly #seenPaths = new Set<string>();
  readonly #maxTotalBytes: number;
  #ignoredFiles = 0;
  #fileCount = 0;
  #totalBytes = 0;
  #openFiles = 0;

  /**
   * @param maxTotalBytes Limit for all unpacked data. For zip archives this is
   *   lower than the global limit when the archive is small (compression ratio check).
   */
  constructor(maxTotalBytes: number = LIMITS.unpackedBytes) {
    this.#maxTotalBytes = maxTotalBytes;
  }

  /**
   * Registers an entry before its data is read.
   * Returns `null` for directories and ignored files; their data may be discarded
   * (but must still be passed to `countBytes`).
   */
  begin(rawPath: string, declaredSize?: number): PendingFile | null {
    const check = checkPath(rawPath);
    if (check.kind === 'ignored') this.#ignoredFiles++;
    if (check.kind !== 'file') return null;

    if (++this.#fileCount > LIMITS.files) fail('too_many_files', { params: { max: LIMITS.files } });

    // Case-insensitive: "Manifest.json" and "manifest.json" would collide on Windows and macOS.
    const key = check.path.toLowerCase();
    if (this.#seenPaths.has(key)) fail('duplicate_file', { file: check.path });
    this.#seenPaths.add(key);

    const maxBytes = LIMITS.fileBytes[check.fileKind];
    if (declaredSize !== undefined && declaredSize > maxBytes) {
      fail('file_too_large', { file: check.path, params: { max: toMb(maxBytes) } });
    }
    this.#openFiles++;
    return new PendingFile(this, check.path, check.fileKind, check.mime, maxBytes);
  }

  /** Counts unpacked bytes, including those of skipped entries. */
  countBytes(length: number): void {
    this.#totalBytes += length;
    if (this.#totalBytes > LIMITS.unpackedBytes) {
      fail('unpacked_too_large', { params: { max: toMb(LIMITS.unpackedBytes) } });
    }
    if (this.#totalBytes > this.#maxTotalBytes) fail('suspicious_compression');
  }

  addFile(file: ArchiveFile): void {
    this.#openFiles--;
    const type = fileTypeFor(extensionOf(file.path));
    if (!type?.matches(file.bytes)) {
      fail('file_content_mismatch', { file: file.path, params: { expected: file.mime } });
    }
    this.#files.set(file.path, file);
  }

  build(): Archive {
    // Data of a file never finished arriving: the archive is cut off.
    if (this.#openFiles > 0) fail('corrupt_archive');
    if (this.#fileCount === 0) fail('empty_import');
    return { files: stripTopFolder(this.#files), ignoredFiles: this.#ignoredFiles };
  }
}

/**
 * Many people zip the course *folder* instead of its contents, so every path
 * starts with e.g. `spanish-a1/`. If manifest.json is inside a single top
 * folder, that folder is removed from all paths.
 */
function stripTopFolder(files: Map<string, ArchiveFile>): Map<string, ArchiveFile> {
  if (files.has('manifest.json')) return files;

  const topFolders = new Set([...files.keys()].map((path) => path.split('/')[0]));
  const [top] = topFolders;
  if (topFolders.size !== 1 || !files.has(`${top}/manifest.json`)) return files;

  const prefix = `${top}/`;
  const stripped = new Map<string, ArchiveFile>();
  for (const [path, file] of files) {
    const inner = path.slice(prefix.length);
    stripped.set(inner, { ...file, path: inner });
  }
  return stripped;
}
