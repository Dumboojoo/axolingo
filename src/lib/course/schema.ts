/**
 * The .axo course format, defined with zod (https://zod.dev).
 *
 * This file is the single source of truth:
 * - the import layer validates every course file against these schemas, and
 * - `npm run schema:build` turns them into the JSON Schema files in /schema,
 *   which course creators can use in their editor.
 *
 * Unknown fields are dropped while parsing. Error messages are codes such as
 * `axo:invalid_id`; the import layer turns them into translated messages.
 *
 * Note: imports in this file use explicit `.ts` extensions so Node can run the
 * schema generator script directly.
 */
import { z } from 'zod';
import { LIMITS } from './limits.ts';

/** The course format version this app understands. */
export const COURSE_FORMAT_VERSION = 1;

const T = LIMITS.text;

/** An error code for the import layer, carried in the zod issue message. */
const code = (name: string) => ({ error: `axo:${name}` });

// ── Building blocks ──────────────────────────────────────────────────────────

/** HTML tags (`<b>`, `</script>`, `<!--`, `<?xml`). Course text is plain text only. */
const HTML_TAG = /<\s*[a-z!?/]/i;
/** Invisible control characters (line breaks and tabs are fine). */
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

/** Plain text: not empty, limited length, no HTML, no control characters. */
function text(maxLength: number) {
  return z
    .string()
    .min(1)
    .max(maxLength)
    .refine((value) => !HTML_TAG.test(value), code('html_not_allowed'))
    .refine((value) => !CONTROL_CHARS.test(value), code('control_characters'));
}

/** ID of a unit, lesson, word or grammar topic, e.g. `buenos-dias`. */
const ITEM_ID = /^[a-z0-9]+([_-][a-z0-9]+)*$/;
const itemId = z
  .string()
  .max(T.id)
  .regex(ITEM_ID, code('invalid_id'))
  .meta({ description: 'Lower-case letters, digits, "-" and "_", e.g. "buenos-dias".' });

/** Folder or file name without extension, e.g. `01-greetings`. */
const ENTRY_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const entryName = z.string().max(T.id).regex(ENTRY_NAME, code('invalid_name'));

/** Course ID: a-z, 0-9, "." and "-", e.g. `axolingo.spanish-a1`. */
const COURSE_ID = /^[a-z0-9]+([.-][a-z0-9]+)*$/;

/** `de`, `es`, `pt-br` … */
const LANGUAGE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/;
const language = z.string().max(16).regex(LANGUAGE, code('invalid_language'));

/** Semantic version: major.minor.patch, e.g. `1.0.0`. */
const VERSION = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;

const level = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], code('invalid_level'));

/** Path segments inside a course: no hidden files, no "..", no special characters. */
const SEGMENT = '[A-Za-z0-9_-][A-Za-z0-9._-]*';
const AUDIO_PATH = new RegExp(`^audio(/${SEGMENT})*/${SEGMENT}\\.(mp3|ogg)$`);
const IMAGE_PATH = new RegExp(`^(images(/${SEGMENT})*/)?${SEGMENT}\\.(png|jpe?g|webp)$`);

const audioPath = z
  .string()
  .max(T.path)
  .regex(AUDIO_PATH, code('invalid_audio_path'))
  .meta({ description: 'Path of an .mp3 or .ogg file inside the course, e.g. "audio/hola.mp3".' });

const imagePath = z
  .string()
  .max(T.path)
  .regex(IMAGE_PATH, code('invalid_image_path'))
  .meta({ description: 'Path of a .png, .jpg or .webp file inside the course.' });

/** IDs of words and grammar topics an exercise practises (for spaced repetition). */
const teaches = z
  .array(itemId)
  .max(20)
  .optional()
  .meta({ description: 'IDs from vocabulary.json or grammar.json that this exercise practises.' });

function hasDuplicates(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

/** Counts how often each string occurs. */
function countValues(values: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

// ── Files ────────────────────────────────────────────────────────────────────

export const ManifestSchema = z
  .object({
    format_version: z.literal(COURSE_FORMAT_VERSION, code('unsupported_format_version')),
    id: z.string().max(T.courseId).regex(COURSE_ID, code('invalid_course_id')),
    name: text(T.name),
    description: text(T.description).optional(),
    version: z.string().regex(VERSION, code('invalid_version')),
    author: text(T.author),
    license: text(T.license).optional(),
    source_language: language,
    target_language: language,
    level: level.optional(),
    icon: imagePath.optional(),
    units: z
      .array(entryName)
      .min(1)
      .max(LIMITS.units)
      .optional()
      .meta({ description: 'Order of the unit folders. If omitted, folders are sorted by name.' })
  })
  .meta({ title: 'Axolingo course manifest (manifest.json)' });

export const UnitSchema = z
  .object({
    id: itemId,
    title: text(T.title),
    description: text(T.description).optional(),
    level: level.optional(),
    lessons: z
      .array(entryName)
      .min(1)
      .max(LIMITS.lessonsPerUnit)
      .optional()
      .meta({ description: 'Order of the lesson files (without .json). If omitted, sorted by name.' })
  })
  .meta({ title: 'Axolingo unit (units/<unit>/unit.json)' });

export const VocabularyItemSchema = z.object({
  id: itemId,
  target: text(T.vocabulary).meta({ description: 'The word in the language being learned.' }),
  source: text(T.vocabulary).meta({ description: "The word in the learner's language." }),
  audio: audioPath.optional(),
  image: imagePath.optional()
});

export const VocabularySchema = z
  .array(VocabularyItemSchema)
  .max(LIMITS.itemsPerFile)
  .meta({ title: 'Axolingo vocabulary (units/<unit>/vocabulary.json)' });

export const GrammarItemSchema = z.object({
  id: itemId,
  title: text(T.title),
  explanation: text(T.explanation).meta({
    description: 'Plain text. **bold**, *italic* and line breaks are supported.'
  })
});

export const GrammarSchema = z
  .array(GrammarItemSchema)
  .max(LIMITS.itemsPerFile)
  .meta({ title: 'Axolingo grammar topics (units/<unit>/grammar.json)' });

// ── Exercises ────────────────────────────────────────────────────────────────

const ChoiceExercise = z
  .object({
    type: z.literal('choice'),
    prompt: text(T.prompt),
    options: z.array(text(T.option)).min(2).max(4),
    answer: text(T.option),
    teaches
  })
  .superRefine((exercise, ctx) => {
    if (hasDuplicates(exercise.options)) {
      ctx.addIssue({ code: 'custom', message: 'axo:duplicate_options', path: ['options'] });
    }
    if (!exercise.options.includes(exercise.answer)) {
      ctx.addIssue({ code: 'custom', message: 'axo:answer_not_in_options', path: ['answer'] });
    }
  });

const TranslateExercise = z.object({
  type: z.literal('translate'),
  prompt: text(T.prompt),
  answers: z.array(text(T.answer)).min(1).max(20),
  teaches
});

const WordBankExercise = z
  .object({
    type: z.literal('word_bank'),
    prompt: text(T.prompt),
    tiles: z.array(text(T.tile)).min(2).max(20),
    answer: text(T.answer).meta({ description: 'The tiles of the answer, separated by spaces.' }),
    teaches
  })
  .superRefine((exercise, ctx) => {
    // Every word of the answer must be available as a tile (as often as it is used).
    const available = countValues(exercise.tiles);
    for (const [word, needed] of countValues(exercise.answer.split(/\s+/))) {
      if ((available.get(word) ?? 0) < needed) {
        ctx.addIssue({
          code: 'custom',
          message: 'axo:answer_not_buildable',
          path: ['answer'],
          params: { word }
        });
        return;
      }
    }
  });

const MatchPairsExercise = z
  .object({
    type: z.literal('match_pairs'),
    pairs: z
      .array(z.tuple([text(T.pairItem), text(T.pairItem)]))
      .min(2)
      .max(8)
      .meta({ description: 'Pairs of [word in the language being learned, translation].' }),
    teaches
  })
  .superRefine((exercise, ctx) => {
    const left = exercise.pairs.map(([target]) => target);
    const right = exercise.pairs.map(([, source]) => source);
    if (hasDuplicates(left) || hasDuplicates(right)) {
      ctx.addIssue({ code: 'custom', message: 'axo:duplicate_pairs', path: ['pairs'] });
    }
  });

const FillBlankExercise = z
  .object({
    type: z.literal('fill_blank'),
    sentence: text(T.prompt).meta({ description: 'A sentence with exactly one blank: ___' }),
    answers: z.array(text(T.answer)).min(1).max(20),
    hint: text(T.prompt).optional().meta({ description: 'Optional translation or hint.' }),
    teaches
  })
  .superRefine((exercise, ctx) => {
    if (exercise.sentence.split('___').length !== 2) {
      ctx.addIssue({ code: 'custom', message: 'axo:blank_missing', path: ['sentence'] });
    }
  });

const ListenExercise = z.object({
  type: z.literal('listen'),
  audio: audioPath.optional().meta({
    description: "Recording to play. If omitted, the app reads the first answer aloud with the device's speech synthesis."
  }),
  answers: z.array(text(T.answer)).min(1).max(20),
  teaches
});

export const ExerciseSchema = z.discriminatedUnion(
  'type',
  [
    ChoiceExercise,
    TranslateExercise,
    WordBankExercise,
    MatchPairsExercise,
    FillBlankExercise,
    ListenExercise
  ],
  code('unknown_exercise_type')
);

export const EXERCISE_TYPES = [
  'choice',
  'translate',
  'word_bank',
  'match_pairs',
  'fill_blank',
  'listen'
] as const;

export const LessonSchema = z
  .object({
    id: itemId,
    title: text(T.title),
    exercises: z.array(ExerciseSchema).min(1).max(LIMITS.exercisesPerLesson)
  })
  .meta({ title: 'Axolingo lesson (units/<unit>/lessons/<lesson>.json)' });

// ── JSON Schema export ───────────────────────────────────────────────────────

/** The JSON Schema files written to /schema by `npm run schema:build`. */
export function buildJsonSchemas(): Record<string, unknown> {
  const schemas = {
    manifest: ManifestSchema,
    unit: UnitSchema,
    vocabulary: VocabularySchema,
    grammar: GrammarSchema,
    lesson: LessonSchema
  };
  return Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [
      name,
      z.toJSONSchema(schema, { target: 'draft-2020-12', io: 'input' })
    ])
  );
}
