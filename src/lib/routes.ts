/**
 * Links to pages that show user data.
 *
 * Course pages use a query parameter (`/course?id=…`) instead of a path segment,
 * because installed courses are only known on the device: a static host such as
 * GitHub Pages can't have a prebuilt page for each of them.
 */
import { resolve } from '$app/paths';
import { CHECKPOINT } from '#lib/lesson/path.ts';

export function courseHref(id: string): string {
  return `${resolve('/course')}?id=${encodeURIComponent(id)}`;
}

/** A lesson, or the checkpoint of a unit when `nodeId` is CHECKPOINT. */
export function lessonHref(courseId: string, unitId: string, nodeId: string): string {
  const query = new URLSearchParams({ course: courseId, unit: unitId });
  if (nodeId === CHECKPOINT) query.set('checkpoint', '1');
  else query.set('lesson', nodeId);
  return `${resolve('/lesson')}?${query}`;
}

/** A review round of everything due in a course. */
export function reviewHref(courseId: string): string {
  return `${resolve('/lesson')}?${new URLSearchParams({ course: courseId, review: '1' })}`;
}

/** Tips and words of a unit. */
export function unitHref(courseId: string, unitId: string): string {
  return `${resolve('/course/unit')}?${new URLSearchParams({ id: courseId, unit: unitId })}`;
}

export function addCourseHref(options: { url?: string; example?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.url) query.set('url', options.url);
  if (options.example) query.set('example', options.example);
  const search = query.toString();
  return resolve('/courses/add') + (search ? `?${search}` : '');
}
