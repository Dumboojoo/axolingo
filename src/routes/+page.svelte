<script lang="ts">
  import { liveQuery } from 'dexie';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import CourseCard from '#lib/components/CourseCard.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import InfinityBadge from '#lib/components/InfinityBadge.svelte';
  import Logo from '#lib/components/Logo.svelte';
  import Mascot from '#lib/components/Mascot.svelte';
  import TodayCard from '#lib/components/TodayCard.svelte';
  import { gameState } from '#lib/game/live.svelte.ts';
  import { listCourses } from '#lib/db/courses.ts';
  import { getItemStates } from '#lib/db/learning.ts';
  import { t, type MessageKey } from '#lib/i18n/index.ts';
  import { BUNDLED_COURSES } from '#lib/import/bundled.ts';
  import { getDailyGoal } from '#lib/stores/preferences.svelte.ts';
  import { dueStates } from '#lib/srs/review.ts';
  import { addCourseHref } from '#lib/routes.ts';

  /**
   * The installed courses with the number of items due for review. Updates by
   * itself whenever a course is installed or deleted, or a session is saved
   * (also in other tabs).
   */
  const courses = liveQuery(async () => {
    const list = await listCourses();
    const states = await getItemStates(list.map((installed) => installed.id));
    const now = Date.now();
    return list.map((installed) => ({ installed, due: dueStates(states, installed.course, now).length }));
  });

  const features: { title: MessageKey; text: MessageKey; accent: string }[] = [
    {
      title: 'home.feature.unlimited.title',
      text: 'home.feature.unlimited.text',
      accent: 'var(--color-brand)'
    },
    {
      title: 'home.feature.offline.title',
      text: 'home.feature.offline.text',
      accent: 'var(--color-success)'
    },
    { title: 'home.feature.open.title', text: 'home.feature.open.text', accent: 'var(--color-pink)' }
  ];
</script>

<svelte:head>
  <title>{t('app.name')}</title>
</svelte:head>

<section class="hero">
  <span class="pixels" aria-hidden="true"></span>
  <Logo />
  <h1>{t('home.title')}</h1>
  <p class="subtitle">{t('home.subtitle')}</p>
  <InfinityBadge />
</section>

{#if $courses}
  {#if $courses.length > 0}
    {#if gameState()}<TodayCard game={gameState()!} goal={getDailyGoal()} />{/if}
    <section class="courses" aria-labelledby="courses-title">
      <h2 id="courses-title">{t('home.courses.title')}</h2>
      <ul>
        {#each $courses as { installed, due } (installed.id)}
          <li><CourseCard {installed} {due} /></li>
        {/each}
      </ul>
      <Button variant="secondary" wide href={addCourseHref()}>
        <Icon name="plus" size={20} />
        {t('home.add_course')}
      </Button>
    </section>
  {:else}
    <Card>
      <Mascot pose="wave" width={220} />
      <h2>{t('home.empty.title')}</h2>
      <p class="muted">{t('home.empty.text')}</p>
      <Button wide href={addCourseHref()}>
        <Icon name="plus" size={20} />
        {t('home.add_course')}
      </Button>
      {#if BUNDLED_COURSES.includes('spanish-a1')}
        <Button variant="secondary" wide href={addCourseHref({ example: 'spanish-a1' })}>
          {t('home.empty.example')}
        </Button>
      {/if}
    </Card>
  {/if}
{/if}

<ul class="features">
  {#each features as feature (feature.title)}
    <li style:--accent={feature.accent}>
      <h3>{t(feature.title)}</h3>
      <p class="muted">{t(feature.text)}</p>
    </li>
  {/each}
</ul>

<style>
  .hero {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    text-align: center;
  }

  h1 {
    font-size: clamp(1.75rem, 6vw, 2.5rem);
    color: var(--color-text);
  }

  .subtitle {
    max-width: 30rem;
    color: var(--color-text-muted);
    font-size: 1.125rem;
  }

  .muted {
    color: var(--color-text-muted);
  }

  .courses {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .courses h2 {
    font-size: 1.375rem;
  }

  .courses ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* A few loose "pixels", like the ones on the axolotl in the logo. */
  .pixels {
    position: absolute;
    inset-block-start: 0;
    inset-inline-end: 8%;
    width: var(--pixel);
    height: var(--pixel);
    background: var(--color-brand);
    box-shadow:
      calc(var(--pixel) * 1) calc(var(--pixel) * -1) 0 var(--color-brand-soft),
      calc(var(--pixel) * -2) calc(var(--pixel) * 1) 0 var(--color-pink),
      calc(var(--pixel) * 2) calc(var(--pixel) * 2) 0 var(--color-brand),
      calc(var(--pixel) * -1) calc(var(--pixel) * 3) 0 var(--color-brand-soft);
  }

  .features {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .features li {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-block-start: 6px solid var(--accent);
    border-radius: var(--radius-m);
    background: var(--color-surface);
  }

  .features h3 {
    font-size: 1.0625rem;
  }
</style>
