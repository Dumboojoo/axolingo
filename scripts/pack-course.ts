/**
 * Checks a course folder with the app's own import layer and packs it into an .axo file.
 *
 *   npm run course:pack -- courses/spanish-a1
 *   npm run course:pack -- path/to/my-course my-course.axo
 *
 * Hidden files and system files (.DS_Store, Thumbs.db …) are left out.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { zipSync } from 'fflate';
import { importCourseArchive, type ImportIssue } from '../src/lib/import/index.ts';

const SKIPPED = /^(\..*|thumbs\.db|ehthumbs\.db|desktop\.ini|__macosx)$/i;

const [folderArg, outArg] = process.argv.slice(2);
if (!folderArg) {
  console.error('Usage: npm run course:pack -- <course folder> [output.axo]');
  process.exit(1);
}

const folder = resolve(folderArg);
const files: Record<string, Uint8Array> = {};

function collect(directory: string): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (SKIPPED.test(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collect(path);
    else if (entry.isFile()) files[relative(folder, path).split(sep).join('/')] = readFileSync(path);
  }
}
collect(folder);

// English messages from the reference language pack.
const messages: Record<string, string | Record<string, string>> = JSON.parse(
  readFileSync(new URL('../lang/en.json', import.meta.url), 'utf8')
).strings;

function describe(issue: ImportIssue): string {
  const params = issue.params ?? {};
  let message = messages[`import.issue.${issue.code}`] ?? issue.code;
  if (typeof message === 'object') message = (params.count === 1 ? message.one : message.other) ?? '';
  const text = message.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
  const where = [
    issue.file,
    issue.exercise && `exercise ${issue.exercise}`,
    issue.entry && `entry ${issue.entry}`,
    issue.field
  ]
    .filter(Boolean)
    .join(', ');
  return where ? `${where}: ${text}` : text;
}

const archive = zipSync(files, { level: 9 });
const result = await importCourseArchive(archive, { type: 'file', name: basename(folder) });

if (!result.ok) {
  console.error(`✗ ${relative(process.cwd(), folder) || '.'} is not a valid course:\n`);
  for (const issue of result.issues) console.error(`  • ${describe(issue)}`);
  process.exit(1);
}

const out = resolve(outArg ?? `${basename(folder)}.axo`);
writeFileSync(out, archive);

const { course, stats } = result.preview;
console.log(`✓ ${course.name} ${course.version}`);
console.log(
  `  ${stats.units} units, ${stats.lessons} lessons, ${stats.exercises} exercises, ` +
    `${stats.vocabulary} words, ${stats.grammar} grammar topics`
);
for (const warning of result.preview.warnings) {
  if (warning.code !== 'unsigned' && warning.code !== 'unknown_source') console.log(`  ! ${describe(warning)}`);
}
console.log(`  → ${relative(process.cwd(), out)} (${(archive.length / 1024).toFixed(1)} kB)`);
console.log(`  SHA-256: ${result.preview.sha256}`);
