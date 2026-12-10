# Axolingo

A free, open-source language learning app with a blue axolotl as its mascot.

- **No energy, no hearts.** Learn as long as you like. The logo, an axolotl curled into ∞, stands for exactly that.
- **No ads, no subscription, no tracking, no account.** All data stays on your device.
- **Offline first.** You only need the internet to download new courses.
- **Courses are modular, like texture packs.** Anyone can create, share and install courses.
- **Fully translatable.** Every text in the app comes from a language pack in [`lang/`](lang/).

> **Status:** early development (Phase 5 of 7: motivation). Offline use as an installable app, backups and the Android and Windows apps come next.

## Getting started

You need [Node.js](https://nodejs.org/) 22 or newer (LTS recommended). On Windows:

```powershell
winget install OpenJS.NodeJS.LTS
```

If PowerShell then says *"running scripts is disabled on this system"* when you run `npm`, allow local scripts for your user once (no admin rights needed):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
```

Alternatively, call `npm.cmd` instead of `npm`.

Then, in the project folder:

```powershell
npm install      # install dependencies (once, and after pulling changes to package.json)
npm run dev      # start the dev server at http://localhost:5173
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run check` | Type-check TypeScript and Svelte files |
| `npm test` | Run the unit tests once (`npm run test:watch` keeps them running) |
| `npm run build` | Build the static site into `build/` |
| `npm run preview` | Serve the built site locally |
| `npm run course:pack -- <folder>` | Check a course folder and pack it into an `.axo` file |
| `npm run schema:build` | Regenerate the JSON Schemas in `schema/` after changing `src/lib/course/schema.ts` |

## Tech stack

- [Svelte 5](https://svelte.dev/) + [SvelteKit 3](https://svelte.dev/docs/kit) as a static single-page app ([`adapter-static`](https://svelte.dev/docs/kit/adapter-static))
- [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Vitest](https://vitest.dev/)
- [Nunito](https://fonts.google.com/specimen/Nunito) font, bundled with the app (no requests to Google)
- [Dexie](https://dexie.org/) (IndexedDB) for courses, [zod](https://zod.dev/) for validation, [fflate](https://github.com/101arrowz/fflate) for unpacking courses
- Planned: FSRS spaced repetition, Capacitor (Android/iOS) and Tauri (desktop)

## Project structure

```
axolingo/
├── .github/workflows/   GitHub Actions: build and deploy to GitHub Pages
├── assets/              Artwork bundled by Vite: logo, app icon, mascot poses, language flags
├── courses/             Courses that ship with the app (Spanish A1 example)
├── docs/                Course format, learning system, motivation and security documentation
├── lang/                Language packs for the app UI (en.json is the reference)
├── schema/              JSON Schemas for course files (generated)
├── scripts/             Node scripts (schema generator, course packer)
├── src/
│   ├── app.html         HTML template
│   ├── styles/          Design tokens (colours, spacing, radii) and base styles
│   ├── lib/
│   │   ├── components/  Reusable UI components (Button, Card, CoursePreview …)
│   │   ├── course/      Course format: schemas, types, limits
│   │   ├── db/          IndexedDB storage (courses, files, progress, memory states, days, achievements)
│   │   ├── game/        XP, streaks and freezes, achievements, sounds
│   │   ├── i18n/        Translation system: t(), plurals, fallbacks, validation
│   │   ├── import/      Secure course import (.axo, folders, URLs)
│   │   ├── lesson/      Lesson flow, answer checking, learning path
│   │   ├── srs/         Spaced repetition (FSRS) and review rounds
│   │   ├── stats/       Language score and statistics
│   │   └── stores/      App settings (theme, daily goal, sounds, storage helpers)
│   └── routes/          Pages (SvelteKit file-based routing)
└── static/              Files served as-is (favicon, app icons)
```

Imports inside the app use [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) defined in `package.json`, for example `import { t } from '#lib/i18n/index.ts'`.

## Learning

- **Learning path:** every unit is a row of lessons on a winding path, finished by a **checkpoint** that mixes exercises from the whole unit. The next lesson is highlighted; later ones are locked as a guide, but can always be started anyway.
- **Six exercise types:** multiple choice, translate, build the sentence from tiles, match pairs, fill in the blank, and listen and type (course recording or the device's speech synthesis).
- **Tolerant checking:** case, punctuation and extra spaces don't matter; missing accents and small typos count as right, with a hint.
- **Mistakes come back** at the end of the lesson until they're right. The result screen shows accuracy, time and number of exercises.
- **Tips:** each unit has a page with its grammar explanations and words (with pronunciation).
- **Keyboard:** Enter checks and continues, 1–4 pick an option, number keys work in match pairs, Backspace removes the last tile.
- **Spaced repetition with [FSRS](https://github.com/open-spaced-repetition/ts-fsrs):** every word and grammar topic has its own memory state. Due items are collected in a **review** round; the course page and the start page show how much is due.
- **Language score:** the number of words and grammar topics that sit securely, with a rough level (A1–C2) from the courses and a history chart.
- **Statistics:** words learned, accuracy, study time, lessons and the hardest words.

How grades, reviews and the score are worked out: **[docs/learning-system.md](docs/learning-system.md)**. Reminder notifications come with the mobile app (Phase 6).

## Motivation

- **XP** for every lesson, checkpoint and review, with a bonus for no mistakes and for **combos** (5 right answers in a row).
- **Daily goal** of 10, 20, 50 or 100 XP, chosen in the settings.
- **Flame (streak):** days in a row with at least one lesson or review, shown in the top bar. **Streak freezes** save the flame on a day off; they're earned with XP, never bought.
- **Achievements** for milestones such as streaks, words learned and XP, with progress on the statistics page.
- **Axo reacts:** a hop for right answers, a comforting sway and a kind word for mistakes, and a jump with pixel confetti for milestones (no animations with *reduce motion*).
- **Sounds** generated in the browser (no audio files), switchable in the settings.

All rules and numbers: **[docs/motivation.md](docs/motivation.md)**.

## Courses

Courses are `.axo` files: ZIP archives with JSON, images and audio, in a documented format that anyone can write with a text editor.

- **[Course format](docs/course-format.md)**: structure, all fields, exercise types, limits, packing and sharing
- **[Security](docs/security.md)**: every check a course passes before it is installed
- **[Example course](courses/spanish-a1)**: Spanish A1 for German speakers, 3 units

In the app: **Add course** accepts an `.axo` file, an unpacked course folder (handy while writing a course), or an HTTPS address. A link like `…/courses/add?url=https://example.com/course.axo` opens the import for a course directly.

## Translations

The app UI never contains hard-coded text. Components only use keys:

```svelte
<button>{t('settings.title')}</button>
<p>{t('settings.about.version', { version: '1.0.0' })}</p>
```

Language packs are JSON files in [`lang/`](lang/). `en.json` defines every key; other packs translate them. Missing keys fall back to English.

```json
{
  "meta": { "code": "fr", "name": "Français", "author": "You", "version": "1.0.0", "format_version": 1 },
  "strings": {
    "settings.title": "Paramètres",
    "streak.days": { "one": "{count} jour", "other": "{count} jours" }
  }
}
```

- `{placeholders}` are filled in by the app.
- Plural forms follow the language's own rules (`zero`, `one`, `two`, `few`, `many`, `other`; `other` is required).
- Right-to-left languages set `"direction": "rtl"` in `meta`.

**Adding a language:** copy `lang/en.json` to `lang/<code>.json`, change `meta` and translate the strings. The app picks the file up automatically. Optionally add a flag as `assets/flags/<code>.webp` (4:3, e.g. 160 × 120 px); it is shown in the language list and on courses for that language. `npm test` checks that built-in packs are complete and use the same placeholders as English.

## Deployment (GitHub Pages)

Every push to `main` builds the app and publishes it via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). One-time setup in the GitHub repository: **Settings → Pages → Source: GitHub Actions**.

The site runs under a sub-path (`https://<user>.github.io/axolingo/`), which the workflow passes in as `BASE_PATH`. To build like that locally:

```powershell
$env:BASE_PATH = '/axolingo'; npm run build; npm run preview
```

## License

- Code: [MIT](LICENSE)
- Example courses in [`courses/`](courses/): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Found a security problem? Please see [SECURITY.md](SECURITY.md).
