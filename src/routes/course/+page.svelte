<!--
  An installed course: /course?id=<course id>
  Shows what the course contains. Playing lessons follows in the next phase.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import CourseIcon from '#lib/components/CourseIcon.svelte';
  import CourseStats from '#lib/components/CourseStats.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import { languagePair, sourceText } from '#lib/components/course-text.ts';
  import { deleteCourse, getCourse, getCourseFile } from '#lib/db/courses.ts';
  import type { InstalledCourse } from '#lib/db/database.ts';
  import { formatBytes, t } from '#lib/i18n/index.ts';
  import { addCourseHref } from '#lib/routes.ts';

  const id = $derived(page.url.searchParams.get('id') ?? '');
  let entry = $state.raw<InstalledCourse>();
  let loaded = $state(false);

  $effect(() => {
    const requested = id;
    let stale = false;
    loaded = false;
    getCourse(requested).then((found) => {
      if (stale) return;
      entry = found;
      loaded = true;
    });
    return () => {
      stale = true;
    };
  });

  const title = $derived(
    !loaded ? '' : entry ? entry.course.name : t('course.not_found.title')
  );

  let confirmingDelete = $state(false);
  let deleting = $state(false);

  async function remove() {
    deleting = true;
    try {
      await deleteCourse(id);
      await goto(resolve('/'));
    } finally {
      deleting = false;
    }
  }
</script>

<svelte:head>
  <title>{title ? `${title} · ${t('app.name')}` : t('app.name')}</title>
</svelte:head>

{#if loaded}
  {#if !entry}
    <PageTitle title={t('course.not_found.title')} />
    <Card>
      <p>{t('course.not_found.text')}</p>
      <Button href={resolve('/')}>{t('error.back_home')}</Button>
    </Card>
  {:else}
    {@const course = entry.course}
    <PageTitle title={course.name} />

    <Card>
      <div class="head">
        <CourseIcon
          icon={course.icon ? getCourseFile(course.id, course.icon) : undefined}
          language={course.target_language}
          size={72}
        />
        <div class="title">
          <p class="languages">{languagePair(course)}</p>
          <p class="muted">
            {#if course.level}{t('course.level', { level: course.level })}&ensp;·&ensp;{/if}{t('course.author', {
              author: course.author
            })}
          </p>
        </div>
      </div>
      {#if course.description}<p>{course.description}</p>{/if}
      <CourseStats stats={entry.stats} />
    </Card>

    <section class="units" aria-labelledby="units-title">
      <h2 id="units-title">{t('course.units')}</h2>
      <p class="note">{t('course.lessons_coming')}</p>
      <ol>
        {#each course.units as unit, index (unit.folder)}
          <li class="unit">
            <span class="unit-number">{t('course.unit_number', { number: index + 1 })}</span>
            <h3>{unit.title}</h3>
            {#if unit.description}<p class="muted">{unit.description}</p>{/if}
            <ol class="lessons">
              {#each unit.lessons as lesson (lesson.file)}
                <li>
                  <span class="dot" aria-hidden="true"></span>
                  {lesson.title}
                  <span class="muted small">
                    {t('course.stats.exercises', { count: lesson.exercises.length })}
                  </span>
                </li>
              {/each}
            </ol>
          </li>
        {/each}
      </ol>
    </section>

    <Card>
      <dl class="details">
        <dt>{t('import.preview.version')}</dt>
        <dd>{course.version}</dd>
        {#if course.license}
          <dt>{t('import.preview.license')}</dt>
          <dd>{course.license}</dd>
        {/if}
        <dt>{t('import.preview.size')}</dt>
        <dd>{formatBytes(entry.sizeBytes)}</dd>
        <dt>{t('import.preview.source')}</dt>
        <dd>{sourceText(entry.source)}</dd>
      </dl>

      {#if entry.source.type === 'url'}
        <Button variant="secondary" wide href={addCourseHref({ url: entry.source.url })}>
          <Icon name="refresh" size={20} />
          {t('course.check_update')}
        </Button>
      {/if}

      {#if confirmingDelete}
        <div class="confirm" role="alert">
          <p>{t('course.delete_confirm', { name: course.name })}</p>
          <Button variant="danger" wide disabled={deleting} onclick={remove}>{t('course.delete_yes')}</Button>
          <Button variant="secondary" wide disabled={deleting} onclick={() => (confirmingDelete = false)}>
            {t('common.cancel')}
          </Button>
        </div>
      {:else}
        <button type="button" class="delete" onclick={() => (confirmingDelete = true)}>
          <Icon name="trash" size={20} />
          {t('course.delete')}
        </button>
      {/if}
    </Card>
  {/if}
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .title {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .languages {
    font-size: 1.125rem;
    font-weight: 800;
  }

  .muted {
    color: var(--color-text-muted);
  }

  .small {
    font-size: 0.875rem;
  }

  h2 {
    font-size: 1.25rem;
  }

  .units {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .units > ol {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .note {
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-m);
    background: var(--color-brand-soft);
    font-weight: 600;
  }

  .unit {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
    border: 2px solid var(--color-border);
    border-inline-start: 6px solid var(--color-brand);
    border-radius: var(--radius-l);
    background: var(--color-surface);
  }

  .unit-number {
    color: var(--color-primary-text);
    font-size: 0.8125rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  h3 {
    font-size: 1.125rem;
  }

  .lessons {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: var(--space-2) 0 0;
    padding: 0;
    list-style: none;
  }

  .lessons li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-weight: 700;
  }

  .dot {
    width: 0.75rem;
    height: 0.75rem;
    border: 3px solid var(--color-border-strong);
    border-radius: 50%;
  }

  .details {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-2) var(--space-4);
    margin: 0 0 var(--space-2);
  }

  dt {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .confirm {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-m);
    background: var(--color-danger-soft);
  }

  .delete {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-4);
    border: 0;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--color-danger-text);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .delete:hover {
    background: var(--color-danger-soft);
  }
</style>
