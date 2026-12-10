/**
 * JSON parsing for untrusted files: valid UTF-8 only, limited nesting depth.
 * (The size of each file is already limited by the archive layer.)
 */
import { LIMITS } from '#lib/course/limits.ts';
import { fail } from './issues.ts';

const decoder = new TextDecoder('utf-8', { fatal: true });

/** Decodes UTF-8 (a byte order mark is removed). Throws for invalid byte sequences. */
export function decodeUtf8(bytes: Uint8Array): string {
  try {
    return decoder.decode(bytes);
  } catch {
    return fail('not_utf8');
  }
}

/**
 * Returns true if the JSON text nests objects/arrays deeper than `maxDepth`.
 * Scans the text once, skipping string contents, and stops as soon as the limit is hit.
 */
export function isNestedTooDeep(text: string, maxDepth: number): boolean {
  let depth = 0;
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (char === '\\') i++; // skip the escaped character
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
    } else if (char === '{' || char === '[') {
      if (++depth > maxDepth) return true;
    } else if (char === '}' || char === ']') {
      depth--;
    }
  }
  return false;
}

export function parseJson(bytes: Uint8Array): unknown {
  const text = decodeUtf8(bytes);
  if (isNestedTooDeep(text, LIMITS.jsonDepth)) {
    fail('json_too_deep', { params: { max: LIMITS.jsonDepth } });
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : '';
    return fail('invalid_json', { params: { detail } });
  }
}
