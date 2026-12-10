/**
 * Allowed file types and their "magic bytes" (the first bytes of a file that
 * identify its real format). A file must have an allowed extension AND content
 * that matches it, so e.g. a script renamed to `.png` is rejected.
 *
 * SVG is deliberately not allowed: it is text that can contain scripts.
 */

export type FileKind = 'json' | 'image' | 'audio';

interface FileType {
  kind: FileKind;
  mime: string;
  /** Checks the magic bytes. JSON has none; it is checked by parsing it. */
  matches(bytes: Uint8Array): boolean;
}

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((byte, i) => bytes[offset + i] === byte);
}

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];
const RIFF = ascii('RIFF');
const WEBP = ascii('WEBP');
const OGG = ascii('OggS');
const ID3 = ascii('ID3');

const isPng = (b: Uint8Array) => startsWith(b, PNG);
const isJpeg = (b: Uint8Array) => startsWith(b, JPEG);
const isWebp = (b: Uint8Array) => startsWith(b, RIFF) && startsWith(b, WEBP, 8);
const isOgg = (b: Uint8Array) => startsWith(b, OGG);
/** MP3: an ID3 tag, or directly an MPEG audio frame (11 sync bits set). */
const isMp3 = (b: Uint8Array) =>
  startsWith(b, ID3) || (b[0] === 0xff && b[1] !== undefined && (b[1] & 0xe0) === 0xe0);

/** The whitelist, by lower-case extension. A Map, so names like "constructor" never match. */
const FILE_TYPES = new Map<string, FileType>([
  ['json', { kind: 'json', mime: 'application/json', matches: () => true }],
  ['png', { kind: 'image', mime: 'image/png', matches: isPng }],
  ['jpg', { kind: 'image', mime: 'image/jpeg', matches: isJpeg }],
  ['jpeg', { kind: 'image', mime: 'image/jpeg', matches: isJpeg }],
  ['webp', { kind: 'image', mime: 'image/webp', matches: isWebp }],
  ['mp3', { kind: 'audio', mime: 'audio/mpeg', matches: isMp3 }],
  ['ogg', { kind: 'audio', mime: 'audio/ogg', matches: isOgg }]
]);

export const ALLOWED_EXTENSIONS = [...FILE_TYPES.keys()];

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : '';
}

export function fileTypeFor(extension: string): FileType | undefined {
  return FILE_TYPES.get(extension);
}
