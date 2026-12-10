// Axolingo runs entirely in the browser (it needs localStorage, IndexedDB …), so
// pages are never rendered on a server. Prerendering still writes one HTML shell
// per page, which lets GitHub Pages serve /settings etc. as plain files.
export const ssr = false;
export const prerender = true;
