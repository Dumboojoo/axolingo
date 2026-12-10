/**
 * Links to pages that show user data.
 *
 * Course pages use a query parameter (`/course?id=…`) instead of a path segment,
 * because installed courses are only known on the device: a static host such as
 * GitHub Pages can't have a prebuilt page for each of them.
 */
import { resolve } from '$app/paths';

export function courseHref(id: string): string {
  return `${resolve('/course')}?id=${encodeURIComponent(id)}`;
}

export function addCourseHref(options: { url?: string; example?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.url) query.set('url', options.url);
  if (options.example) query.set('example', options.example);
  const search = query.toString();
  return resolve('/courses/add') + (search ? `?${search}` : '');
}
