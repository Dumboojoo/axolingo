# The Axolingo course format (`.axo`)

An Axolingo course is a folder of JSON files, images and audio. Packed into a ZIP
file with the extension `.axo`, it can be shared and installed like a texture pack.
Anyone can create one with a text editor; no programming is needed.

This document describes **format version 1**.

- [Folder structure](#folder-structure)
- [manifest.json](#manifestjson)
- [unit.json](#unitjson)
- [vocabulary.json](#vocabularyjson)
- [grammar.json](#grammarjson)
- [Lessons and exercises](#lessons-and-exercises)
- [IDs and references](#ids-and-references)
- [Images and audio](#images-and-audio)
- [Limits](#limits)
- [Creating, testing and sharing a course](#creating-testing-and-sharing-a-course)
- [Editor support (JSON Schema)](#editor-support-json-schema)

The complete example is the Spanish course in [`courses/spanish-a1`](../courses/spanish-a1).

## Folder structure

```
my-course/
├── manifest.json               ← required: describes the course
├── units/
│   ├── 01-greetings/
│   │   ├── unit.json           ← required: title of the unit
│   │   ├── vocabulary.json     ← optional: words taught in this unit
│   │   ├── grammar.json        ← optional: grammar explanations
│   │   └── lessons/
│   │       ├── 01-hello.json   ← at least one lesson per unit
│   │       └── 02-goodbye.json
│   └── 02-food/
│       └── …
├── audio/                      ← optional: .mp3 / .ogg
│   └── hola.mp3
└── images/                     ← optional: .png / .jpg / .webp
    └── icon.png
```

Rules for all names:

- Files and folders may only use `A–Z a–z 0–9 - _ .` (no spaces, no umlauts).
- Hidden files (starting with `.`) and system files like `Thumbs.db` or `__MACOSX` are ignored.
- Only these file types are allowed: `.json`, `.png`, `.jpg`/`.jpeg`, `.webp`, `.mp3`, `.ogg`.
  Anything else, **including SVG, HTML and JavaScript**, makes the import fail.
- All JSON files must be saved as UTF-8.

Units and lessons are shown **sorted by their folder/file name** unless you list
them explicitly (see `units` in manifest.json and `lessons` in unit.json). A
number prefix such as `01-`, `02-` … keeps the order clear.

## manifest.json

```json
{
  "format_version": 1,
  "id": "anna.spanish-a1",
  "name": "Spanisch für Anfänger (A1)",
  "description": "Die ersten Schritte auf Spanisch.",
  "version": "1.0.0",
  "author": "Anna",
  "license": "CC-BY-SA-4.0",
  "source_language": "de",
  "target_language": "es",
  "level": "A1",
  "icon": "images/icon.png",
  "units": ["01-greetings", "02-food"]
}
```

| Field | Required | Description |
| --- | --- | --- |
| `format_version` | yes | Always `1` for this version of the format. |
| `id` | yes | Unique, permanent ID of the course: `a–z 0–9 . -`, max. 100 characters. Use a prefix of your own, e.g. `anna.spanish-a1`. **Never change it**: updates are recognised by the ID. |
| `name` | yes | Name of the course (max. 100 characters). |
| `description` | no | Short description (max. 1000 characters). |
| `version` | yes | `major.minor.patch`, e.g. `1.0.0`. Increase it with every release. |
| `author` | yes | Who made the course. |
| `license` | no | License of the content, ideally an [SPDX ID](https://spdx.org/licenses/) such as `CC-BY-SA-4.0`. |
| `source_language` | yes | Language of the learner, as a language code: `de`, `en`, `pt-br` … |
| `target_language` | yes | Language being learned, e.g. `es`. |
| `level` | no | `A1`, `A2`, `B1`, `B2`, `C1` or `C2`. |
| `icon` | no | Path of an image in the course, ideally 512 × 512 px. |
| `units` | no | Order of the unit folders. If given, only these units are used. |

Course texts are written in the **learner's language** (here German). The app's
own buttons and menus come from its language packs and are not part of a course.

## unit.json

```json
{
  "id": "greetings",
  "title": "Begrüßung",
  "description": "Hallo sagen und sich verabschieden",
  "level": "A1",
  "lessons": ["01-hello", "02-goodbye"]
}
```

| Field | Required | Description |
| --- | --- | --- |
| `id` | yes | ID of the unit (see [IDs](#ids-and-references)). |
| `title` | yes | Title (max. 100 characters). |
| `description` | no | Short description. |
| `level` | no | Level of this unit, if it differs from the course. |
| `lessons` | no | Order of the lesson files in `lessons/` (without `.json`). |

## vocabulary.json

The words a unit teaches. The app uses them for spaced repetition (FSRS) and the
word list.

```json
[
  { "id": "hola", "target": "hola", "source": "hallo", "audio": "audio/hola.mp3" },
  { "id": "la-manzana", "target": "la manzana", "source": "der Apfel", "image": "images/apple.webp" }
]
```

| Field | Required | Description |
| --- | --- | --- |
| `id` | yes | ID of the word, unique in the whole course. |
| `target` | yes | The word in the language being learned. |
| `source` | yes | The translation in the learner's language. |
| `audio` | no | Pronunciation (`audio/…mp3` or `.ogg`). Without it, the app uses the device's speech synthesis. |
| `image` | no | A picture of the word. |

## grammar.json

Short explanations, shown as tips in the lessons.

```json
[
  {
    "id": "articles",
    "title": "Der, die, das auf Spanisch",
    "explanation": "Spanisch hat nur zwei Artikel: **el** (männlich) und **la** (weiblich).\n\n*el* café, *la* leche"
  }
]
```

`explanation` is plain text (max. 10,000 characters). It supports three kinds of markup,
and nothing else: `**bold**`, `*italic*` and line breaks (`\n`; an empty line starts
a new paragraph). **HTML is not allowed** anywhere in a course.

## Lessons and exercises

Each file in `lessons/` is one lesson:

```json
{
  "id": "hello",
  "title": "Hallo sagen",
  "exercises": [
    { "type": "choice", "prompt": "Wie sagt man „hallo“?", "options": ["hola", "adiós"], "answer": "hola", "teaches": ["hola"] }
  ]
}
```

A lesson has 1–200 exercises. Every exercise may have a `teaches` list with the IDs
of the words and grammar topics it practises. Spaced repetition uses these to
decide what you should review, and review rounds reuse your exercises through
them. **Give every exercise a `teaches` list:** words and topics that no exercise
practises are never reviewed and never count for the language score.
See [the learning system](learning-system.md) for the details.

### `choice`: multiple choice

```json
{ "type": "choice", "prompt": "Was heißt „gracias“?", "options": ["danke", "bitte", "hallo"], "answer": "danke" }
```

2–4 different `options`; `answer` must be one of them. The app shuffles the options.

### `translate`: translate a sentence

```json
{ "type": "translate", "prompt": "Guten Morgen!", "answers": ["¡Buenos días!", "Buenos días"] }
```

The learner types the translation. `answers` lists every accepted solution (1–20).

Typed answers (`translate`, `fill_blank`, `listen`) are checked tolerantly, so you
don't need to list these variants:

- Upper/lower case, punctuation such as `¡ ! ¿ ?` and extra spaces are ignored.
- Missing accents (`dias` for `días`) count as correct, with a hint showing the right spelling.
- Small typos in longer words (one letter in words of 4–7 letters, two in longer words,
  including swapped neighbours like `garcias`) count as correct, with a hint.
- Words of up to 3 letters must be exact, so `un` and `una` stay different words.
  Missing or extra words are always wrong.

List real alternatives instead, such as `["Buenos días", "Buen día"]`.

### `word_bank`: build the answer from tiles

```json
{ "type": "word_bank", "prompt": "Ich bin Anna.", "tiles": ["Soy", "Anna.", "Eres", "hola"], "answer": "Soy Anna." }
```

`answer` is the correct tiles separated by spaces. Every word of the answer must be a
tile; the other tiles are distractors.

### `match_pairs`: match pairs

```json
{ "type": "match_pairs", "pairs": [["uno", "eins"], ["dos", "zwei"], ["tres", "drei"]] }
```

2–8 pairs of `[language being learned, translation]`. Each word may only appear once.

### `fill_blank`: fill in the blank

```json
{ "type": "fill_blank", "sentence": "Buenos ___, señora.", "answers": ["días"], "hint": "Guten Morgen, Frau …" }
```

`sentence` contains exactly one blank `___` (three underscores). `hint` is optional.

### `listen`: listen and type

```json
{ "type": "listen", "audio": "audio/buenos-dias.mp3", "answers": ["buenos días"] }
```

The learner hears a sentence and types it. Without `audio`, the app reads the first
answer aloud using the device's speech synthesis.

## IDs and references

IDs of units, lessons, words and grammar topics use lower-case letters, digits,
`-` and `_`: `buenos-dias`, `el_cafe`, `uno`.

- Unit IDs must be unique in the course, and lesson IDs must be unique within their unit.
- Word and grammar IDs share **one namespace for the whole course**, so a lesson in
  unit 3 can practise a word from unit 1 via `teaches`.
- Every ID in `teaches` must exist in some `vocabulary.json` or `grammar.json`,
  and every `audio`/`image`/`icon` path must point to a file in the course.
  Links to the internet are not allowed.

Don't rename IDs in an update of your course: the learner's progress is stored by ID.

## Images and audio

- Images: `.png`, `.jpg`/`.jpeg` or `.webp` in `images/` (or the course root for the icon).
- Audio: `.mp3` or `.ogg` in `audio/`.
- Every file is checked by its content: a `.png` must really be a PNG.
- Files that no lesson or word refers to are not installed (you'll see a note).
- Keep files small: WebP for pictures, Ogg/MP3 at ≈ 64 kbit/s for speech is plenty.

## Limits

To protect devices, the import rejects courses that are too big or too deep:

| What | Limit |
| --- | --- |
| `.axo` file | 50 MB |
| Unpacked course | 200 MB |
| Number of files | 5,000 |
| One JSON file | 2 MB |
| One image | 5 MB |
| One audio file | 10 MB |
| Path length / folder depth | 200 characters / 6 levels |
| Units per course, lessons per unit, exercises per lesson | 200 each |
| Words or grammar topics per file | 5,000 |
| JSON nesting | 32 levels |

## Creating, testing and sharing a course

1. **Start from the example.** Copy `courses/spanish-a1`, give it a new `id`, and change the texts.
2. **Test it as a folder.** In Axolingo, open *Add course → Choose folder* and pick your course
   folder. You don't need to pack it while you work. Every problem is listed with the file,
   exercise number and field, for example
   `units/01-greetings/lessons/01-hello.json · Exercise 3 · answer: The answer must be one of the options.`
3. **Pack it.** Either
   - zip the *contents* of the folder (or the folder itself) and rename `.zip` to `.axo`, or
   - in this repository: `npm run course:pack -- path/to/my-course`. This checks the course
     with the app's own import layer, then writes `my-course.axo` and prints its SHA-256 checksum.
4. **Share it.** Upload the `.axo` file anywhere that serves it over HTTPS, for example a
   GitHub repository or release. Learners install it via *Add course → From the internet*,
   or with a link such as `https://<axolingo>/courses/add?url=https://…/my-course.axo`.
   GitHub file links (`github.com/…/blob/…`) are converted to direct downloads automatically.
5. **Update it.** Keep the `id`, raise the `version` and publish the new file. Installing it
   replaces the old version; the app shows "Update from version 1.0.0 to 1.1.0".

Courses are not signed yet, so the app shows every course from outside as
*unsigned* and from an *unknown source*. Signatures are planned for a later version.

## Editor support (JSON Schema)

The folder [`schema/`](../schema) contains a JSON Schema for each file type. Editors use
them for autocompletion, descriptions and error highlighting while you type.

**VS Code:** this repository is already set up (`.vscode/settings.json`). For a course in
another folder, add this to your VS Code settings, with the raw URLs of the schema files:

```json
"json.schemas": [
  { "fileMatch": ["manifest.json"], "url": "https://raw.githubusercontent.com/Dumboojoo/axolingo/main/schema/manifest.schema.json" },
  { "fileMatch": ["units/*/unit.json"], "url": "https://raw.githubusercontent.com/Dumboojoo/axolingo/main/schema/unit.schema.json" },
  { "fileMatch": ["units/*/vocabulary.json"], "url": "https://raw.githubusercontent.com/Dumboojoo/axolingo/main/schema/vocabulary.schema.json" },
  { "fileMatch": ["units/*/grammar.json"], "url": "https://raw.githubusercontent.com/Dumboojoo/axolingo/main/schema/grammar.schema.json" },
  { "fileMatch": ["units/*/lessons/*.json"], "url": "https://raw.githubusercontent.com/Dumboojoo/axolingo/main/schema/lesson.schema.json" }
]
```

The schemas are generated from the validation code (`src/lib/course/schema.ts`) with
`npm run schema:build`, so they always match what the app accepts. A few checks can't be
expressed in JSON Schema and only happen on import: references between files, duplicate
IDs, the answer of a `word_bank`, and the file checks.
