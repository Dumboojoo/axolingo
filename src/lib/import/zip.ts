/**
 * Unpacks .axo files (ZIP archives) with zip bomb protection.
 *
 * The archive is fed to the decompressor in small chunks. After each chunk the
 * unpacked bytes are counted, so a file that would unpack to gigabytes is
 * stopped after a few megabytes instead of filling the memory.
 */
import { Unzip, UnzipInflate } from 'fflate';
import { LIMITS } from '#lib/course/limits.ts';
import { ArchiveBuilder, type Archive } from './archive.ts';
import { ImportError, fail } from './issues.ts';

/** Compressed bytes per step. Deflate expands at most ~1000×, so one step yields ≤ ~16 MB. */
const CHUNK_SIZE = 16 * 1024;

/** Every ZIP file starts with a local file header: "PK\x03\x04". */
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04];

const STORED = 0;
const DEFLATE = 8;

/**
 * Every complete ZIP file ends with an "end of central directory" record
 * ("PK\x05\x06", followed by at most 65,535 bytes of comment). A file without
 * it was cut off, e.g. by an interrupted download.
 */
function hasEndRecord(bytes: Uint8Array): boolean {
  const lowest = Math.max(0, bytes.length - 22 - 0xffff);
  for (let i = bytes.length - 22; i >= lowest; i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      return true;
    }
  }
  return false;
}

/** Unpacked data may be at most `compressionRatio` times the archive size (but always ≥ the floor). */
export function maxUnpackedBytes(archiveBytes: number): number {
  return Math.min(
    LIMITS.unpackedBytes,
    Math.max(LIMITS.compressionRatioFloorBytes, archiveBytes * LIMITS.compressionRatio)
  );
}

export function readZip(bytes: Uint8Array): Archive {
  if (bytes.length > LIMITS.archiveBytes) {
    fail('archive_too_large', { params: { max: LIMITS.archiveBytes / (1024 * 1024) } });
  }
  if (!ZIP_SIGNATURE.every((byte, i) => bytes[i] === byte)) fail('not_a_course_file');
  if (!hasEndRecord(bytes)) fail('corrupt_archive');

  const builder = new ArchiveBuilder(maxUnpackedBytes(bytes.length));

  const unzip = new Unzip((entry) => {
    if (entry.compression !== STORED && entry.compression !== DEFLATE) {
      fail('unsupported_compression', { file: entry.name.slice(0, LIMITS.pathLength) });
    }
    const pending = builder.begin(entry.name, entry.originalSize);

    entry.ondata = (error, chunk, final) => {
      if (error) throw error instanceof ImportError ? error : new ImportError({ code: 'corrupt_archive' });
      if (pending) pending.push(chunk);
      else builder.countBytes(chunk.length); // skipped entries still count against the limits
      if (final) pending?.finish();
    };
    entry.start();
  });
  unzip.register(UnzipInflate);

  try {
    for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
      const end = Math.min(offset + CHUNK_SIZE, bytes.length);
      unzip.push(bytes.subarray(offset, end), end === bytes.length);
    }
  } catch (error) {
    if (error instanceof ImportError) throw error;
    fail('corrupt_archive');
  }
  return builder.build();
}
