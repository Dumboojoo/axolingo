<!-- Units, lessons, words … of a course as small pills. -->
<script lang="ts">
  import type { CourseStats } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';

  let { stats, compact = false }: { stats: CourseStats; compact?: boolean } = $props();
</script>

<ul class="stats">
  {#if !compact}<li>{t('course.stats.units', { count: stats.units })}</li>{/if}
  <li>{t('course.stats.lessons', { count: stats.lessons })}</li>
  {#if !compact}<li>{t('course.stats.exercises', { count: stats.exercises })}</li>{/if}
  <li>{t('course.stats.vocabulary', { count: stats.vocabulary })}</li>
  {#if !compact && stats.grammar > 0}<li>{t('course.stats.grammar', { count: stats.grammar })}</li>{/if}
</ul>

<style>
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 0.125rem var(--space-3);
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
    color: var(--color-text-muted);
    font-size: 0.875rem;
    font-weight: 700;
  }
</style>
