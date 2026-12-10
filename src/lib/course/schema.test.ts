import { describe, expect, it } from 'vitest';
import { buildJsonSchemas } from './schema.ts';
import { compareVersions } from './version.ts';

const schemaFiles = import.meta.glob('/schema/*.schema.json', { eager: true, import: 'default' });

describe('JSON Schema files in /schema', () => {
  it('are up to date (run `npm run schema:build` after changing schema.ts)', () => {
    const generated = buildJsonSchemas();
    const onDisk = Object.fromEntries(
      Object.entries(schemaFiles).map(([path, schema]) => [
        path.slice('/schema/'.length, -'.schema.json'.length),
        schema
      ])
    );
    expect(onDisk).toEqual(generated);
  });
});

describe('compareVersions', () => {
  it('compares numerically, part by part', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0', '1.0.1')).toBeLessThan(0);
    expect(compareVersions('2.0.0', '2.0.0')).toBe(0);
  });
});
