/// <reference types="node" />
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/**
 * GitHub Pages serves the app from a sub-path (https://<user>.github.io/axolingo/).
 * The deploy workflow sets BASE_PATH=/axolingo; locally (and later in Tauri/Capacitor) it stays empty.
 */
function readBasePath(): '' | `/${string}` {
  const value = process.env.BASE_PATH ?? '';
  if (value === '') return '';
  if (!value.startsWith('/') || value.endsWith('/')) {
    throw new Error(`BASE_PATH must look like "/axolingo", got "${value}"`);
  }
  return value as `/${string}`;
}

const basePath = readBasePath();

export default defineConfig({
  plugins: [
    // SvelteKit 3 takes its configuration here (there is no svelte.config.js anymore).
    sveltekit({
      adapter: adapter({
        // SPA fallback: GitHub Pages serves 404.html for every unknown URL,
        // and the client-side router takes over from there.
        fallback: '404.html'
      }),
      paths: { base: basePath }
    })
  ],
  define: {
    // Shown in Settings → About. Declared in src/app.d.ts.
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  test: {
    include: ['src/**/*.test.ts']
  }
});
