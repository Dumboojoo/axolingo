/**
 * Every limit of the course format and the import layer, in one place.
 *
 * Courses come from strangers on the internet. These limits make sure that no
 * course, however broken or malicious, can fill the device's memory or freeze
 * the app. They are generous for real courses.
 */

const MB = 1024 * 1024;

export const LIMITS = {
  /** Size of a packed .axo file (or a download). */
  archiveBytes: 50 * MB,
  /** Size of all files together after unpacking. */
  unpackedBytes: 200 * MB,
  /** Unpacked bytes may be at most this many times the packed size (zip bomb protection). */
  compressionRatio: 100,
  /** Small archives may always unpack to this size, whatever their compression ratio. */
  compressionRatioFloorBytes: 10 * MB,
  /** Number of files in a course. */
  files: 5000,
  /** Size of a single file, by type. */
  fileBytes: {
    json: 2 * MB,
    image: 5 * MB,
    audio: 10 * MB
  },
  /** Characters in a file path, and folders in a path. */
  pathLength: 200,
  pathDepth: 6,
  /** Nesting depth of JSON files. The real format needs about 6. */
  jsonDepth: 32,

  /** Maximum number of problems reported for one import. */
  issues: 50,

  units: 200,
  lessonsPerUnit: 200,
  exercisesPerLesson: 200,
  itemsPerFile: 5000,

  /** Maximum length of text fields, in characters. */
  text: {
    id: 64,
    courseId: 100,
    name: 100,
    title: 100,
    description: 1000,
    author: 100,
    license: 64,
    prompt: 500,
    answer: 300,
    option: 200,
    tile: 60,
    pairItem: 100,
    vocabulary: 200,
    explanation: 10_000,
    path: 200
  }
} as const;
