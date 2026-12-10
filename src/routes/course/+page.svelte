<!--
  An installed course: /course?id=<course id>
  The learning path, plus details, updates and deleting at the bottom.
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
  import LearningPath from '#lib/components/LearningPath.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import { languagePair, sourceText } from '#lib/components/course-text.ts';
  import { deleteCourse, getCourse, getCourseFile } from '#lib/db/courses.ts';
  import type { InstalledCourse, ItemState } from '#lib/db/database.ts';
  import { getItemStates } from '#lib/db/learning.ts';
  import { getProgress } from '#lib/db/progress.ts';
  import { formatBytes, formatRelative, t } from '#lib/i18n/index.ts';
  import { buildPath, currentNode, type NodeProgress } from '#lib/lesson/path.ts';
  import { reviewSummary } from '#lib/srs/review.ts';
  import { addCourseHref, lessonHref, reviewHref } from '#lib/routes.ts';

  const id = $derived(page.url.searchParams.get('id') ?? '');
  let entry = $state.raw<InstalledCourse>();
  let progress = $state.raw<NodeProgress[]>([]);
  let items = $state.raw<ItemState[]>([]);
  let loadedAt = $state(0);
  let loaded = $state(false);

  $effect(() => {
    const requested = id;
    let stale = false;
    loaded = false;
    Promise.all([getCourse(requested), getProgress(requested), getItemStates([requested])]).then(
      ([found, nodes, states]) => {
        if (stale) return;
        entry = found;
        progress = nodes;
        items = states;
        loadedAt = Date.now();
        loaded = true;
      }
    );
    return () => {
      stale = true;
    };
  });

  const path = $derived(entry ? buildPath(entry.course, progress) : []);
  const next = $derived(currentNode(path));
  const review = $derived(entry ? reviewSummary(items, entry.course, loadedAt) : undefined);
  const title = $derived(!loaded ? '' : entry ? entry.course.name : t('course.not_found.title'));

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

    <div class="head">
      <CourseIcon
        icon={course.icon ? getCourseFile(course.id, course.icon) : undefined}
        language={course.target_language}
        size={56}
      />
      <div class="head-text">
        <p class="languages">{languagePair(course)}</p>
        {#if course.level}<p class="muted">{t('course.level', { level: course.level })}</p>{/if}
      </div>
    </div>

    {#if next}
      <Button wide href={lessonHref(course.id, next.unitId, next.nodeId)}>{t('course.continue')}</Button>
    {:else}
      <p class="completed">{t('course.completed')}</p>
    {/if}

    {#if review && review.learned > 0}
      <section class={['review', { due: review.due > 0 }]} aria-labelledby="review-title">
        <span class="review-icon"><Icon name="refresh" size={26} /></span>
        <div class="review-text">
          <h2 id="review-title">{t('review.title')}</h2>
          <p>
            {#if review.due > 0}
              {t('review.due', { count: review.due })}
            {:else if review.nextDue}
              {t('review.none_due', { when: formatRelative(review.nextDue, loadedAt) })}
            {/if}
          </p>
        </div>
        {#if review.due > 0}
          <Button href={reviewHref(course.id)}>{t('review.start')}</Button>
        {/if}
      </section>
    {/if}

    <LearningPath courseId={course.id} {path} />

    <Card>
      <h2>{t('course.about')}</h2>
      {#if course.description}<p>{course.description}</p>{/if}
      <CourseStats stats={entry.stats} />

      <dl class="details">
        <dt>{t('import.preview.author')}</dt>
        <dd>{course.author}</dd>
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
    margin-top: calc(var(--space-3) * -1);
  }

  .head-text {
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

  .completed {
    padding: var(--space-4);
    border-radius: var(--radius-m);
    background: var(--color-success-soft);
    color: var(--color-success-text);
    font-weight: 800;
    text-align: center;
  }

  h2 {
    font-size: 1.25rem;
  }

  .review {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-l);
    background: var(--color-surface);
  }

  .review.due {
    border-color: var(--color-pink);
    box-shadow: 0 var(--press-depth) 0 var(--color-pink);
  }

  .review-icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
    color: var(--color-text-muted);
  }

  .due .review-icon {
    background: var(--color-pink);
    /* Dark plum: enough contrast on pink in both themes */
    color: #4a0f2c;
  }

  .review-text {
    display: flex;
    flex: 1 1 12rem;
    flex-direction: column;
    gap: var(--space-1);
  }

  .review-text h2 {
    font-size: 1.125rem;
  }

  .review-text p {
    color: var(--color-text-muted);
    font-weight: 600;
  }

  .review :global(.btn) {
    flex: 1 1 10rem;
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
