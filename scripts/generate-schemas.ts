/**
 * Writes the JSON Schema files in /schema from src/lib/course/schema.ts.
 * Run with: npm run schema:build
 *
 * Course creators can point their editor at these files to get autocompletion
 * and error checking while writing course JSON (see docs/course-format.md).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildJsonSchemas } from '../src/lib/course/schema.ts';

const outDir = new URL('../schema/', import.meta.url);
mkdirSync(outDir, { recursive: true });

for (const [name, schema] of Object.entries(buildJsonSchemas())) {
  const file = new URL(`${name}.schema.json`, outDir);
  writeFileSync(file, `${JSON.stringify(schema, null, 2)}\n`);
  console.log(`wrote schema/${name}.schema.json`);
}
