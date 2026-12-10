/**
 * Helpers for tests: build course archives and folders in memory.
 * (Only imported by *.test.ts files, never by the app.)
 */
import { strToU8, zipSync } from 'fflate';
import type { FolderEntry } from './folder.ts';

/** Path → content. Objects and arrays are written as JSON, strings as UTF-8 text. */
export type FileTree = Record<string, unknown>;

export function toBytes(content: unknown): Uint8Array {
  if (content instanceof Uint8Array) return content;
  if (typeof content === 'string') return strToU8(content);
  return strToU8(JSON.stringify(content, null, 2));
}

export function zip(tree: FileTree, level: 0 | 6 | 9 = 6): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  for (const [path, content] of Object.entries(tree)) files[path] = toBytes(content);
  return zipSync(files, { level });
}

export function folder(tree: FileTree): FolderEntry[] {
  return Object.entries(tree).map(([path, content]) => ({
    path,
    file: new Blob([toBytes(content) as Uint8Array<ArrayBuffer>])
  }));
}

/** Smallest valid files of each media type (just the magic bytes plus padding). */
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
export const MP3 = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 0]);

/** A small but complete, valid course. Tests change single files to break it. */
export function validCourse(): FileTree {
  return {
    'manifest.json': {
      format_version: 1,
      id: 'test.course',
      name: 'Test course',
      version: '1.0.0',
      author: 'Tester',
      source_language: 'de',
      target_language: 'es'
    },
    'units/01-basics/unit.json': { id: 'basics', title: 'Basics' },
    'units/01-basics/vocabulary.json': [
      { id: 'hola', target: 'hola', source: 'hallo', audio: 'audio/hola.mp3' },
      { id: 'agua', target: 'agua', source: 'Wasser', image: 'images/agua.png' }
    ],
    'units/01-basics/grammar.json': [
      { id: 'greetings', title: 'Greetings', explanation: 'Say **hola**.' }
    ],
    'units/01-basics/lessons/01-hello.json': {
      id: 'hello',
      title: 'Hello',
      exercises: [
        { type: 'choice', prompt: 'Hallo?', options: ['hola', 'adiós'], answer: 'hola', teaches: ['hola'] },
        { type: 'translate', prompt: 'Wasser', answers: ['agua'], teaches: ['agua', 'greetings'] },
        { type: 'listen', audio: 'audio/hola.mp3', answers: ['hola'] }
      ]
    },
    'audio/hola.mp3': MP3,
    'images/agua.png': PNG
  };
}
