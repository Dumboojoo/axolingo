# Axolingo

A free, open-source language learning app with a blue axolotl as its mascot.

- **No energy, no hearts.** Learn as long as you like. The logo, an axolotl curled into ∞, stands for exactly that.
- **No ads, no subscription, no tracking, no account.** All data stays on your device.
- **Offline first.** You only need the internet to download new courses.
- **Courses are modular, like texture packs.** Anyone can create, share and install courses.
- **Fully translatable.** Every text in the app comes from a language pack in [`lang/`](lang/).

> **Status:** early development (Phase 1 of 7: project foundation). Courses and lessons come next.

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

## Tech stack

- [Svelte 5](https://svelte.dev/) + [SvelteKit 3](https://svelte.dev/docs/kit) as a static single-page app ([`adapter-static`](https://svelte.dev/docs/kit/adapter-static))
- [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Vitest](https://vitest.dev/)
- [Nunito](https://fonts.google.com/specimen/Nunito) font, bundled with the app (no requests to Google)
- Planned: IndexedDB via Dexie (courses and progress), FSRS spaced repetition, Capacitor (Android/iOS) and Tauri (desktop)

## Project structure

```
axolingo/
├── .github/workflows/   GitHub Actions: build and deploy to GitHub Pages
├── assets/              Source artwork (logo …), bundled by Vite
├── lang/                Language packs for the app UI (en.json is the reference)
├── src/
│   ├── app.html         HTML template
│   ├── styles/          Design tokens (colours, spacing, radii) and base styles
│   ├── lib/
│   │   ├── components/  Reusable UI components (Button, Card, Icon …)
│   │   ├── i18n/        Translation system: t(), plurals, fallbacks, validation
│   │   └── stores/      App settings (theme, storage helpers)
│   └── routes/          Pages (SvelteKit file-based routing)
└── static/              Files served as-is (favicon …)
```

Imports inside the app use [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) defined in `package.json`, for example `import { t } from '#lib/i18n/index.ts'`.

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

**Adding a language:** copy `lang/en.json` to `lang/<code>.json`, change `meta` and translate the strings. The app picks the file up automatically. `npm test` checks that built-in packs are complete and use the same placeholders as English.

## Deployment (GitHub Pages)

Every push to `main` builds the app and publishes it via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). One-time setup in the GitHub repository: **Settings → Pages → Source: GitHub Actions**.

The site runs under a sub-path (`https://<user>.github.io/axolingo/`), which the workflow passes in as `BASE_PATH`. To build like that locally:

```powershell
$env:BASE_PATH = '/axolingo'; npm run build; npm run preview
```

## License

- Code: [MIT](LICENSE)
- Example courses (coming in Phase 2): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
