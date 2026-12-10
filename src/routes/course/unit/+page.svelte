<!--
  Tips and words of a unit: /course/unit?id=<course id>&unit=<unit id>
-->
<script lang="ts">
  import { page } from '$app/state';
  import Card from '#lib/components/Card.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import RichText from '#lib/components/RichText.svelte';
  import SpeakButton from '#lib/components/SpeakButton.svelte';
  import { getCourse } from '#lib/db/courses.ts';
  import type { InstalledCourse } from '#lib/db/database.ts';
  import { t } from '#lib/i18n/index.ts';
  import { courseHref } from '#lib/routes.ts';

  const courseId = $derived(page.url.searchParams.get('id') ?? '');
  const unitId = $derived(page.url.searchParams.get('unit') ?? '');

  let entry = $state.raw<InstalledCourse>();
  let loaded = $state(false);

  $effect(() => {
    const requested = courseId;
    let stale = false;
    getCourse(requested).then((found) => {
      if (stale) return;
      entry = found;
      loaded = true;
    });
    return () => {
      stale = true;
    };
  });

  const unit = $derived(entry?.course.units.find((candidate) => candidate.id === unitId));
</script>

<svelte:head>
  <title>{unit ? `${unit.title} · ` : ''}{t('app.name')}</title>
</svelte:head>

{#if loaded}
  {#if !entry || !unit}
    <PageTitle title={t('unit.not_found')} back={courseHref(courseId)} />
  {:else}
    <PageTitle title={unit.title} back={courseHref(courseId)} />

    {#if unit.grammar.length > 0}
      <section class="section" aria-labelledby="grammar">
        <h2 id="grammar">{t('unit.grammar')}</h2>
        {#each unit.grammar as topic (topic.id)}
          <Card>
            <h3>{topic.title}</h3>
            <RichText text={topic.explanation} />
          </Card>
        {/each}
      </section>
    {/if}

    {#if unit.vocabulary.length > 0}
      <section class="section" aria-labelledby="words">
        <h2 id="words">{t('unit.vocabulary')}</h2>
        <Card>
          <ul class="words">
            {#each unit.vocabulary as word (word.id)}
              <li>
                <SpeakButton
                  text={word.target}
                  language={entry.course.target_language}
                  courseId={entry.course.id}
                  audio={word.audio}
                  label={t('unit.listen', { text: word.target })}
                />
                <span class="target" lang={entry.course.target_language}>{word.target}</span>
                <span class="source" lang={entry.course.source_language}>{word.source}</span>
              </li>
            {/each}
          </ul>
        </Card>
      </section>
    {/if}
  {/if}
{/if}

<style>
  .section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  h2 {
    font-size: 1.375rem;
  }

  h3 {
    font-size: 1.125rem;
  }

  .words {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .words li {
    display: grid;
    grid-template-columns: auto 1fr 1fr;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: 2px solid var(--color-border);
  }

  .words li:last-child {
    border-bottom: 0;
  }

  .target {
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  .source {
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
</style>
