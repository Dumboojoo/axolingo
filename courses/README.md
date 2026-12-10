# Bundled courses

Courses in this folder ship with the app and can be installed from **Add course → Example course**. They are imported through the same validation as every other course.

| Folder | Course | Languages |
|---|---|---|
| [`spanish-a1`](spanish-a1/) | Spanisch für Anfänger (A1) | German → Spanish |

To pack a course as an `.axo` file, run `npm run course:pack -- courses/spanish-a1`. It checks the course with the app's import layer first. Without Node.js: zip the course folder (on Windows: right-click → *Send to* → *Compressed (zipped) folder*) and rename the `.zip` to `.axo`.

`npm test` imports every course in this folder, so a broken course fails the build.

See [docs/course-format.md](../docs/course-format.md) for the format.

## License

The courses in this folder are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). You may share and adapt them, as long as you give credit and share your changes under the same license.
