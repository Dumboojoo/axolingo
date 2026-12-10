# Security of course imports

Courses come from anyone, so Axolingo treats every course as untrusted input.
A course can only ever contain **data** (texts, images, audio) and never code.
Every import, whatever its source, passes the same checks in `src/lib/import/`
before anything is stored:

```
 .axo file ─┐
 folder ────┼─► 1. archive checks ─► 2. course validation ─► 3. preview ─► 4. install
 URL ───────┤   paths, types, sizes,    schemas, IDs,           user           one database
 bundled ───┘   zip bombs               references               confirms       transaction
```

If a check fails, the import stops, nothing is stored, and the user sees which
file, exercise and field is affected.

## 1. Archive and file checks

| Threat | Protection | Code |
| --- | --- | --- |
| **Zip slip / path traversal** (`../../evil`, `/etc/…`, `C:\…`) | Backslashes are normalised to `/`. Absolute paths, drive letters, and empty, `.` or `..` segments are rejected. Names may only contain `A–Z a–z 0–9 . - _`. | `paths.ts` |
| Hidden or system files (`.git`, `.DS_Store`, `__MACOSX`, `Thumbs.db`) | Ignored, never stored. Their bytes still count towards the size limits. | `paths.ts` |
| **Executable or active content** (`.js`, `.html`, `.svg`, `.exe` …) | Whitelist of extensions: `.json .png .jpg .jpeg .webp .mp3 .ogg`. SVG is excluded on purpose, because it can contain scripts. | `file-types.ts` |
| Disguised files (a script named `.png`) | **Magic bytes**: the content must match the extension (PNG, JPEG, WebP, MP3, OGG signatures). | `file-types.ts` |
| **Zip bombs** | The archive is unpacked as a stream in 16 KB chunks, and the bytes are counted *while* inflating, so the sizes the archive claims are never trusted. Limits: 50 MB packed, 200 MB unpacked, max. 100× compression (above 10 MB), 5,000 files, and per file 2 MB JSON / 5 MB image / 10 MB audio. | `zip.ts`, `archive.ts` |
| Damaged or truncated archives | ZIP signature and end record are checked, and only "stored" and "deflate" compression are accepted. Any reader error is reported as a damaged file. | `zip.ts` |
| Name collisions (`a.json` and `A.json`) | Rejected, case-insensitively, because some file systems treat them as the same file. | `archive.ts` |
| Huge folders dropped onto the page | The total size is checked from the file list before any file is read. | `folder.ts` |

## 2. Content checks

| Threat | Protection | Code |
| --- | --- | --- |
| Malformed or malicious JSON | Strict UTF-8 decoding. The nesting depth is checked (max. 32) **before** `JSON.parse` to prevent stack exhaustion. | `safe-json.ts` |
| **Script injection / XSS** | Every text field is rejected if it contains HTML tags (`<script`, `<img`, `</`, `<!--` …) or control characters. The app also never renders course text as HTML: Svelte escapes all output, and the grammar markup (`**bold**`, `*italic*`) is rendered by building elements, never via `innerHTML`. | `schema.ts` |
| Prototype pollution, unexpected fields | Validation with zod schemas: only known fields are kept, everything else is dropped. Lookups use `Map`s, never plain objects keyed by course data. | `schema.ts`, `course-loader.ts` |
| Oversized content | Maximum length for every text, and maximum counts for units, lessons, exercises and words (see `limits.ts`). | `limits.ts` |
| Broken references | Every `teaches` ID must exist. Every audio, image and icon path must point to a checked file **inside** the course, so external URLs (tracking pixels) are impossible. | `course-loader.ts` |
| Duplicate IDs | Rejected, because they would mix up the learning progress. | `course-loader.ts` |

## 3. Downloads

| Threat | Protection | Code |
| --- | --- | --- |
| Insecure transport | **HTTPS only**, and redirects must stay on HTTPS. URLs with user names or passwords are rejected. | `download.ts` |
| Leaking data to the course host | Requests are sent without cookies or credentials (`credentials: "omit"`) and without a referrer. | `download.ts` |
| Huge downloads | `Content-Length` is checked first, and the stream is cut off at 50 MB even if the server lies. | `download.ts` |
| Tampered downloads | A SHA-256 checksum is computed for every course and shown in the preview. If an expected checksum is given (e.g. from a future course catalogue), a mismatch stops the import. | `download.ts` |

## 4. Before and during installation

- **Preview first:** the user sees name, author, version, contents, size, source and checksum,
  and has to confirm. Notes include:
  - *unsigned* and *unknown source* for every course from outside the app (signatures are planned)
  - *update*, *downgrade* or *same version* when a course with the same ID is installed
  - *different source* when an update comes from somewhere else than the installed version,
    so a course can't silently take over another course's ID
  - unused files and ignored system files
- **Atomic install:** course data and media are written to IndexedDB in **one transaction**.
  If anything fails, nothing changes and an older installed version stays intact.
- Only media that the course actually uses is stored.

## Tests

`src/lib/import/import.test.ts` contains deliberately malicious courses: zip slip
variants, zip bombs (also hidden in ignored files), forbidden file types, disguised
files, script tags and other HTML, control characters, deeply nested and broken JSON,
non-UTF-8 files, missing references and media, external URLs, duplicate IDs, wrong
checksums, HTTP downloads and oversized downloads. Every one of them must be rejected
with the right error code. Run them with `npm test`.

## Reporting a vulnerability

See [SECURITY.md](../SECURITY.md).
