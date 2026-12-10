/**
 * Downloads a course from the internet: HTTPS only, no cookies or credentials,
 * a hard size limit while downloading, and an optional SHA-256 check.
 */
import { LIMITS } from '#lib/course/limits.ts';
import { fail } from './issues.ts';

export interface DownloadOptions {
  /** If given, the download must have exactly this SHA-256 hash (hex). */
  expectedSha256?: string;
  /** Allows http://localhost, for testing courses on your own computer. */
  allowLocalhost?: boolean;
  /** For tests. */
  fetch?: typeof fetch;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function isLocalhost(url: URL): boolean {
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
}

function isAllowedProtocol(url: URL, allowLocalhost: boolean): boolean {
  return url.protocol === 'https:' || (allowLocalhost && url.protocol === 'http:' && isLocalhost(url));
}

/** Validates the address and turns links to GitHub file pages into raw download links. */
export function parseCourseUrl(input: string, allowLocalhost = false): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return fail('invalid_url');
  }
  if (!isAllowedProtocol(url, allowLocalhost)) fail('https_only');
  if (url.username || url.password) fail('invalid_url');

  // https://github.com/<user>/<repo>/blob/<branch>/<path> shows an HTML page, not the file.
  const githubFile = url.hostname === 'github.com' && /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url.pathname);
  if (githubFile) {
    return new URL(`https://raw.githubusercontent.com/${githubFile[1]}/${githubFile[2]}/${githubFile[3]}`);
  }
  return url;
}

async function readWithLimit(response: Response, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = () => fail('archive_too_large', { params: { max: maxBytes / (1024 * 1024) } });

  const reader = response.body?.getReader();
  if (!reader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.length > maxBytes ? tooLarge() : bytes;
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      tooLarge();
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

export async function downloadCourse(
  input: string,
  options: DownloadOptions = {}
): Promise<{ bytes: Uint8Array; url: string; sha256: string }> {
  const allowLocalhost = options.allowLocalhost ?? false;
  const url = parseCourseUrl(input, allowLocalhost);

  let response: Response;
  try {
    response = await (options.fetch ?? fetch)(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    });
  } catch {
    return fail('network_error');
  }
  if (!response.ok) fail('download_failed', { params: { status: response.status } });
  // A redirect must not lead away from HTTPS.
  if (response.url && !isAllowedProtocol(new URL(response.url), allowLocalhost)) fail('https_only');

  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (declaredLength > LIMITS.archiveBytes) {
    fail('archive_too_large', { params: { max: LIMITS.archiveBytes / (1024 * 1024) } });
  }

  const bytes = await readWithLimit(response, LIMITS.archiveBytes);
  const sha256 = await sha256Hex(bytes);
  if (options.expectedSha256 && sha256 !== options.expectedSha256.trim().toLowerCase()) {
    fail('checksum_mismatch');
  }
  return { bytes, url: url.href, sha256 };
}
