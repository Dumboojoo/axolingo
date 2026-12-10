/**
 * Checks file paths from a course archive or folder.
 *
 * Zip-slip protection: an archive can contain paths like `../../evil.js` or
 * `C:\Windows\...` that try to escape the course folder. Axolingo never writes
 * course files to the file system, but it still rejects such paths outright:
 * a course that contains them is broken or malicious.
 */
import { LIMITS } from '#lib/course/limits.ts';
import { extensionOf, fileTypeFor, type FileKind } from './file-types.ts';
import { fail } from './issues.ts';

/** Allowed characters in a folder or file name. No leading dot (hidden files). */
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

/** Operating system clutter that zip tools add. Ignored, never imported. */
const SYSTEM_FILES = new Set(['thumbs.db', 'ehthumbs.db', 'desktop.ini', '__macosx']);

export type PathCheck =
  | { kind: 'directory' }
  | { kind: 'ignored' }
  | { kind: 'file'; path: string; fileKind: FileKind; mime: string };

export function checkPath(rawPath: string): PathCheck {
  // Some Windows zip tools write "\" as the separator. Treat it as "/" and then
  // apply the same strict rules, so "..\" tricks are caught just like "../".
  const path = rawPath.replaceAll('\\', '/');
  const shown = path.slice(0, LIMITS.pathLength);

  if (path.length > LIMITS.pathLength) fail('path_too_long', { params: { path: shown } });
  // Absolute paths: "/etc/…", "//server/share", "C:/…"
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) fail('unsafe_path', { params: { path } });

  const isDirectory = path.endsWith('/');
  const segments = (isDirectory ? path.slice(0, -1) : path).split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    fail('unsafe_path', { params: { path } });
  }

  // Hidden files and folders (".DS_Store", ".git/…") and OS clutter are skipped.
  if (segments.some((s) => s.startsWith('.') || SYSTEM_FILES.has(s.toLowerCase()))) {
    return { kind: 'ignored' };
  }
  if (isDirectory) return { kind: 'directory' };

  if (segments.length > LIMITS.pathDepth + 1) fail('path_too_long', { params: { path } });
  if (!segments.every((segment) => SEGMENT.test(segment))) {
    fail('invalid_file_name', { file: path });
  }

  const extension = extensionOf(path);
  const type = fileTypeFor(extension);
  if (!type) {
    fail('file_type_not_allowed', { file: path, params: { extension: extension || '–' } });
  }
  return { kind: 'file', path, fileKind: type.kind, mime: type.mime };
}
