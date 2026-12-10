<!--
  An installed course in the course list. The whole card is a link to the
  course page. `due` shows how many words and topics wait for a review.
-->
<script lang="ts">
  import type { InstalledCourse } from '#lib/db/database.ts';
  import { getCourseFile } from '#lib/db/courses.ts';
  import { languageName, t } from '#lib/i18n/index.ts';
  import { courseHref } from '#lib/routes.ts';
  import CourseIcon from './CourseIcon.svelte';
  import CourseStats from './CourseStats.svelte';
  import Icon from './Icon.svelte';

  let { installed, due = 0 }: { installed: InstalledCourse; due?: number } = $props();

  const course = $derived(installed.course);
  const icon = $derived(course.icon ? getCourseFile(course.id, course.icon) : undefined);
</script>

<a class="course" href={courseHref(course.id)}>
  <CourseIcon {icon} language={course.target_language} />
  <span class="text">
    <span class="name">{course.name}</span>
    <span class="languages">
      {t('course.languages', {
        from: languageName(course.source_language),
        to: languageName(course.target_language)
      })}
      {#if course.level}· {course.level}{/if}
    </span>
    <CourseStats stats={installed.stats} compact />
    {#if due > 0}
      <span class="due"><Icon name="refresh" size={16} />{t('review.due_short', { count: due })}</span>
    {/if}
  </span>
</a>

<style>
  .course {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-l);
    background: var(--color-surface);
    box-shadow: 0 var(--press-depth) 0 var(--color-border);
    color: var(--color-text);
    text-decoration: none;
    transition:
      transform 80ms ease-out,
      box-shadow 80ms ease-out,
      border-color 120ms;
  }

  .course:hover {
    border-color: var(--color-brand);
  }

  .course:active {
    transform: translateY(var(--press-depth));
    box-shadow: 0 0 0 var(--color-border);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .name {
    font-size: 1.125rem;
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  .languages {
    color: var(--color-text-muted);
    font-weight: 600;
  }

  .due {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: var(--space-1);
    margin-top: var(--space-1);
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-full);
    background: var(--color-pink);
    color: #4a0f2c;
    font-size: 0.875rem;
    font-weight: 800;
  }

  @media (prefers-reduced-motion: reduce) {
    .course {
      transition: none;
    }
  }
</style>
