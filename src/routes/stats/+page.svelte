<!--
  Statistics: today (daily goal, flame, freezes), then per learned language the
  language score with its level and history, a few key numbers and the hardest
  words, and finally all achievements.
-->
<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import AchievementBadge from '#lib/components/AchievementBadge.svelte';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import LanguageFlag from '#lib/components/LanguageFlag.svelte';
  import Mascot from '#lib/components/Mascot.svelte';
  import Modal from '#lib/components/Modal.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import RichText from '#lib/components/RichText.svelte';
  import ScoreChart from '#lib/components/ScoreChart.svelte';
  import SpeakButton from '#lib/components/SpeakButton.svelte';
  import TodayCard from '#lib/components/TodayCard.svelte';
  import { listCourses } from '#lib/db/courses.ts';
  import type { InstalledCourse } from '#lib/db/database.ts';
  import { gameState } from '#lib/game/live.svelte.ts';
  import { listAchievements, type AchievementOverview } from '#lib/game/state.ts';
  import { formatDuration, formatNumber, languageName, t } from '#lib/i18n/index.ts';
  import { localDay } from '#lib/stats/days.ts';
  import { loadOverview, targetLanguages, type LanguageOverview } from '#lib/stats/overview.ts';
  import { LEVEL_REACHED } from '#lib/stats/score.ts';
  import { getDailyGoal } from '#lib/stores/preferences.svelte.ts';

  /** The chart shows at most this many days. */
  const HISTORY_DAYS = 90;

  let installed = $state.raw<InstalledCourse[]>();
  let language = $state<string>();
  let overview = $state.raw<LanguageOverview>();
  let explainOpen = $state(false);
  let achievements = $state.raw<AchievementOverview[]>([]);

  const languages = $derived(
    installed ? targetLanguages(installed).sort((a, b) => languageName(a).localeCompare(languageName(b))) : []
  );

  onMount(() => {
    listAchievements(getDailyGoal()).then((list) => (achievements = list));
    listCourses().then((list) => {
      installed = list;
      language = languages[0];
    });
  });

  $effect(() => {
    const requested = language;
    const courses = installed;
    if (!requested || !courses) return;
    let stale = false;
    loadOverview(requested, courses).then((loaded) => {
      if (!stale) overview = loaded;
    });
    return () => {
      stale = true;
    };
  });

  const learnedAnything = $derived(
    overview ? overview.score.words.learned + overview.score.grammar.learned > 0 || overview.stats.lessons > 0 : false
  );
  const history = $derived.by(() => {
    if (!overview) return [];
    const since = localDay(new Date(Date.now() - HISTORY_DAYS * 86_400_000));
    return overview.history.filter((snapshot) => snapshot.day >= since);
  });
  const percent = (share: number) => Math.round(share * 100);
  const unlocked = $derived(achievements.filter((entry) => entry.record).length);
  // Unlocked first (newest first), then the closest to being unlocked.
  const sortedAchievements = $derived(
    [...achievements].sort(
      (a, b) =>
        (b.record?.unlockedAt ?? -1) - (a.record?.unlockedAt ?? -1) ||
        b.value / b.achievement.target - a.value / a.achievement.target
    )
  );
</script>

<svelte:head>
  <title>{t('stats.title')} · {t('app.name')}</title>
</svelte:head>

<PageTitle title={t('stats.title')} />

{#if gameState() && (gameState()!.totalXp > 0 || gameState()!.streak.longest > 0)}
  <TodayCard game={gameState()!} goal={getDailyGoal()} detailed />
{/if}

{#if installed && languages.length === 0}
  <Card>
    <Mascot pose="wave" width={200} />
    <h2>{t('stats.empty.title')}</h2>
    <p class="muted">{t('stats.empty.text')}</p>
    <Button wide href={resolve('/')}>{t('error.back_home')}</Button>
  </Card>
{:else if overview}
  {#if languages.length > 1}
    <div class="languages" role="group" aria-label={t('stats.language')}>
      {#each languages as code (code)}
        <button
          type="button"
          class={['language', { selected: code === language }]}
          aria-pressed={code === language}
          onclick={() => (language = code)}
        >
          <LanguageFlag {code} height={18} />
          {languageName(code)}
        </button>
      {/each}
    </div>
  {/if}

  {#if !learnedAnything}
    <Card>
      <Mascot pose="wave" width={200} />
      <h2>{t('stats.empty.title')}</h2>
      <p class="muted">{t('stats.empty.text')}</p>
    </Card>
  {:else}
    {@const score = overview.score}
    {@const stats = overview.stats}

    <Card>
      <div class="hero">
        <LanguageFlag code={overview.language} height={30} />
        <div>
          <h2 class="hero-title">{t('stats.score.title')} · {languageName(overview.language)}</h2>
          <p class="hero-number">{formatNumber(score.score)}</p>
          <p class="muted">{t('stats.score.text')}</p>
          <p class="breakdown">
            {t('course.stats.vocabulary', { count: score.words.secure })} ·
            {t('course.stats.grammar', { count: score.grammar.secure })}
          </p>
        </div>
      </div>

      <div class="level">
        {#if score.next}
          <p class="level-title">
            {score.reached ? t('stats.level.reached', { level: score.reached }) + ' · ' : ''}
            {t('stats.level.next', { level: score.next.level })}
          </p>
          <div class="meter" aria-hidden="true">
            <span class="meter-fill" style:width="{percent(score.next.share)}%"></span>
            <span class="meter-goal" style:left="{percent(LEVEL_REACHED)}%"></span>
          </div>
          <p class="muted level-share">
            <span>{t('stats.level.share', { percent: percent(score.next.share), level: score.next.level })}</span>
            <span>{t('stats.level.goal', { percent: percent(LEVEL_REACHED) })}</span>
          </p>
        {:else if score.reached}
          <p class="level-title">{t('stats.level.reached', { level: score.reached })}</p>
          <p class="muted">{t('stats.level.all')}</p>
        {:else}
          <p class="muted">{t('stats.level.none')}</p>
        {/if}
      </div>

      <button type="button" class="explain" onclick={() => (explainOpen = true)}>
        {t('stats.explain.button')}
      </button>
    </Card>

    <Card>
      <h2>{t('stats.history.title')}</h2>
      {#if history.length >= 2}
        <ScoreChart {history} />
      {:else}
        <p class="muted">{t('stats.history.empty')}</p>
      {/if}
    </Card>

    <dl class="tiles">
      <div class="tile">
        <dt>{t('stats.tiles.words')}</dt>
        <dd>{formatNumber(score.words.learned)}</dd>
        <dd class="note">{t('stats.tiles.words_secure', { count: formatNumber(score.words.secure) })}</dd>
      </div>
      <div class="tile">
        <dt>{t('stats.tiles.accuracy')}</dt>
        <dd>{stats.accuracy === undefined ? '–' : t('stats.percent', { percent: percent(stats.accuracy) })}</dd>
        <dd class="note">{t('stats.tiles.accuracy_note')}</dd>
      </div>
      <div class="tile">
        <dt>{t('stats.tiles.time')}</dt>
        <dd>{formatDuration(stats.studyMs)}</dd>
      </div>
      <div class="tile">
        <dt>{t('stats.tiles.lessons')}</dt>
        <dd>{formatNumber(stats.lessons)}</dd>
        {#if stats.reviews > 0}
          <dd class="note">{t('stats.tiles.reviews', { count: stats.reviews })}</dd>
        {/if}
      </div>
    </dl>

    <Card>
      <h2>{t('stats.hardest.title')}</h2>
      {#if stats.hardestWords.length === 0}
        <p class="muted">{t('stats.hardest.empty')}</p>
      {:else}
        <ul class="words">
          {#each stats.hardestWords as hard (hard.courseId + hard.word.id)}
            <li>
              <SpeakButton
                text={hard.word.target}
                language={hard.language}
                courseId={hard.courseId}
                audio={hard.word.audio}
                label={t('unit.listen', { text: hard.word.target })}
              />
              <span class="word">
                <span class="target" lang={hard.language}>{hard.word.target}</span>
                <span class="source">{hard.word.source}</span>
              </span>
              <span class="wrong">{t('stats.hardest.wrong', { count: hard.wrong })}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>
  {/if}
{/if}

{#if achievements.length > 0}
  <Card>
    <div class="achievements-head">
      <h2>{t('achievements.title')}</h2>
      <p class="muted">{t('achievements.unlocked', { count: unlocked, total: achievements.length })}</p>
    </div>
    <ul class="achievements">
      {#each sortedAchievements as entry (entry.achievement.id)}
        <li>
          <AchievementBadge
            achievement={entry.achievement}
            done={!!entry.record}
            value={entry.value}
            unlockedAt={entry.record?.unlockedAt}
          />
        </li>
      {/each}
    </ul>
  </Card>
{/if}

<Modal open={explainOpen} title={t('stats.explain.title')} onclose={() => (explainOpen = false)}>
  <RichText text={t('stats.explain.text')} />
</Modal>

<style>
  h2 {
    font-size: 1.25rem;
  }

  .muted {
    color: var(--color-text-muted);
  }

  .achievements-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
  }

  .achievements {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: var(--space-4) var(--space-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .languages {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .language {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-full);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .language.selected {
    border-color: var(--color-primary);
    background: var(--color-brand-soft);
  }

  .hero {
    display: flex;
    align-items: flex-start;
    gap: var(--space-4);
  }

  .hero :global(img) {
    margin-top: var(--space-1);
  }

  .hero-title {
    color: var(--color-text-muted);
    font-size: 0.9375rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .hero-number {
    font-size: 3.5rem;
    font-weight: 900;
    line-height: 1.1;
    color: var(--color-primary-text);
  }

  .breakdown {
    margin-top: var(--space-1);
    font-weight: 700;
  }

  .level {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-top: var(--space-3);
    border-top: 2px solid var(--color-border);
  }

  .level-title {
    font-weight: 800;
  }

  .meter {
    position: relative;
    height: 0.875rem;
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
  }

  .meter-fill {
    display: block;
    height: 100%;
    min-width: 0.875rem;
    border-radius: inherit;
    background: var(--chart-line);
  }

  .meter-goal {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 2px;
    background: var(--color-text-muted);
  }

  .level-share {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .explain {
    align-self: flex-start;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-primary-text);
    font: inherit;
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: var(--space-3);
    margin: 0;
  }

  .tile {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-m);
    background: var(--color-surface);
  }

  .tile dt {
    color: var(--color-text-muted);
    font-size: 0.875rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .tile dd {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
  }

  .tile .note {
    color: var(--color-text-muted);
    font-size: 0.875rem;
    font-weight: 700;
  }

  .words {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .words li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: 2px solid var(--color-border);
  }

  .words li:last-child {
    border-bottom: 0;
  }

  .word {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .target {
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  .source {
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }

  .wrong {
    flex-shrink: 0;
    color: var(--color-danger-text);
    font-weight: 800;
  }
</style>
