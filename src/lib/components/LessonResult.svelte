<!--
  The screen after a lesson: how it went, the XP earned, the daily goal, the
  flame and new achievements, then continue or practise again.
-->
<script lang="ts" module>
  import type { Achievement } from '#lib/game/achievements.ts';
  import type { XpBreakdown } from '#lib/game/xp.ts';

  /** What the session changed in the game. Missing when it couldn't be worked out. */
  export interface GameOutcome {
    xp: XpBreakdown;
    xpToday: number;
    goal: number;
    /** This session reached the daily goal. */
    goalReached: boolean;
    /** Streak length, when this was the first session of the day. */
    streak?: number;
    achievements: Achievement[];
  }
</script>

<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { isPerfect } from '#lib/game/xp.ts';
  import type { SessionStats } from '#lib/lesson/session.svelte.ts';
  import AchievementBadge from './AchievementBadge.svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';

  interface Props {
    stats: SessionStats;
    durationMs: number;
    kind: 'lesson' | 'checkpoint' | 'review';
    /** Words and grammar topics practised (graded for spaced repetition). */
    practised: number;
    saveFailed: boolean;
    outcome?: GameOutcome;
    oncontinue: () => void;
    /** "Practise again", or for reviews "Keep reviewing". Hidden when not given. */
    onagain?: () => void;
    againLabel?: string;
  }

  let { stats, durationMs, kind, practised, saveFailed, outcome, oncontinue, onagain, againLabel }: Props = $props();

  const titles = { lesson: 'result.lesson', checkpoint: 'result.checkpoint', review: 'result.review' } as const;
  const baseLabels = { lesson: 'result.xp.lesson', checkpoint: 'result.xp.checkpoint', review: 'result.xp.review' } as const;

  const percent = $derived(Math.round(stats.accuracy * 100));
  const perfect = $derived(isPerfect(stats));
  const minutes = $derived(Math.floor(durationMs / 60_000));
  const seconds = $derived(String(Math.floor((durationMs % 60_000) / 1000)).padStart(2, '0'));
  const celebrate = $derived(!!outcome && (outcome.goalReached || outcome.achievements.length > 0));
  const goalShare = $derived(outcome ? Math.min(1, outcome.xpToday / outcome.goal) : 0);

  let heading = $state<HTMLElement>();
  $effect(() => heading?.focus());
</script>

<section class="result">
  <Mascot mood={celebrate ? 'celebrate' : perfect ? 'happy' : 'idle'} width={220} />

  <h1 tabindex="-1" bind:this={heading}>{t(titles[kind])}</h1>
  {#if perfect}<p class="perfect">{t('result.perfect')}</p>{/if}

  {#if outcome?.streak}
    <p class="streak"><Icon name="flame" size={26} />{t('result.streak', { count: outcome.streak })}</p>
  {/if}

  <dl class="stats">
    {#if outcome}
      <div class="stat xp">
        <dt>{t('result.xp')}</dt>
        <dd>{t('result.xp_value', { xp: outcome.xp.total })}</dd>
      </div>
    {/if}
    <div class="stat accuracy">
      <dt>{t('result.accuracy')}</dt>
      <dd>{t('result.percent', { percent })}</dd>
    </div>
    <div class="stat time">
      <dt>{t('result.time')}</dt>
      <dd>{t('result.time_value', { minutes, seconds })}</dd>
    </div>
    <div class="stat count">
      <dt>{t('result.exercises')}</dt>
      <dd>{stats.exercises}</dd>
    </div>
  </dl>

  {#if outcome}
    <ul class="breakdown">
      <li>{t(baseLabels[kind], { xp: outcome.xp.base })}</li>
      {#if outcome.xp.perfect}<li>{t('result.xp.perfect', { xp: outcome.xp.perfect })}</li>{/if}
      {#if outcome.xp.combo}<li>{t('result.xp.combo', { xp: outcome.xp.combo })}</li>{/if}
    </ul>

    <div class={['goal', { reached: outcome.xpToday >= outcome.goal }]}>
      <p class="goal-label">
        <Icon name="target" size={20} />
        {outcome.goalReached ? t('game.goal.done') : t('game.goal.title')}
        <span class="goal-value">{t('game.goal.progress', { xp: outcome.xpToday, goal: outcome.goal })}</span>
      </p>
      <span
        class="goal-track"
        role="progressbar"
        aria-label={t('game.goal.title')}
        aria-valuemin={0}
        aria-valuemax={outcome.goal}
        aria-valuenow={Math.min(outcome.xpToday, outcome.goal)}
      >
        <span class="goal-fill" style:width="{goalShare * 100}%"></span>
      </span>
    </div>
  {/if}

  {#if practised > 0 && !saveFailed}
    <p class="practised">{t('result.practised', { count: practised })}</p>
  {/if}

  {#if outcome && outcome.achievements.length > 0}
    <div class="achievements">
      <h2>{t('result.achievements', { count: outcome.achievements.length })}</h2>
      <ul>
        {#each outcome.achievements as achievement (achievement.id)}
          <li><AchievementBadge {achievement} done /></li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if saveFailed}<p class="error" role="alert">{t('result.save_failed')}</p>{/if}

  <div class="actions">
    <Button wide onclick={oncontinue}>{t('result.continue')}</Button>
    {#if onagain}
      <Button variant="secondary" wide onclick={onagain}>{againLabel ?? t('result.again')}</Button>
    {/if}
  </div>
</section>

<style>
  .result {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    width: min(30rem, 100%);
    margin: auto;
    padding: var(--space-6) var(--space-4);
    text-align: center;
  }

  h1 {
    font-size: clamp(1.75rem, 7vw, 2.25rem);
    color: var(--color-primary-text);
    outline: none;
  }

  .practised {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  .perfect {
    margin-top: calc(var(--space-4) * -1);
    padding: var(--space-1) var(--space-4);
    border-radius: var(--radius-full);
    background: var(--color-success-soft);
    color: var(--color-success-text);
    font-weight: 900;
  }

  .streak {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-flame-text);
    font-size: 1.25rem;
    font-weight: 900;
  }

  .streak :global(svg) {
    color: var(--color-flame);
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-3);
    width: 100%;
    margin: 0;
  }

  @media (min-width: 30rem) {
    .stats {
      grid-template-columns: none;
      grid-auto-columns: 1fr;
      grid-auto-flow: column;
    }
  }

  .stat {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 2px solid var(--accent);
    border-radius: var(--radius-m);
    background: var(--accent);
  }

  .xp {
    --accent: #b86e00;
  }

  .accuracy {
    --accent: var(--color-success);
  }

  .time {
    --accent: var(--color-primary);
  }

  .count {
    --accent: #b03a73;
  }

  dt {
    padding: var(--space-1);
    color: #ffffff;
    font-size: 0.8125rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  dd {
    margin: 0;
    padding: var(--space-3) var(--space-2);
    border-radius: calc(var(--radius-m) - 2px);
    background: var(--color-surface);
    font-size: 1.375rem;
    font-weight: 900;
  }

  .breakdown {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-1) var(--space-3);
    margin: calc(var(--space-3) * -1) 0 0;
    padding: 0;
    list-style: none;
    color: var(--color-text-muted);
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .goal {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-l);
    background: var(--color-surface);
  }

  .goal-label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-weight: 900;
  }

  .goal-label :global(svg) {
    color: var(--color-primary-text);
  }

  .reached .goal-label :global(svg) {
    color: var(--color-success-text);
  }

  .goal-value {
    margin-inline-start: auto;
    color: var(--color-text-muted);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .goal-track {
    display: block;
    height: 0.875rem;
    overflow: hidden;
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
  }

  .goal-fill {
    display: block;
    height: 100%;
    min-width: 0.875rem;
    border-radius: inherit;
    background: var(--color-primary);
    transition: width 600ms ease-out;
  }

  .reached .goal-fill {
    background: var(--color-success);
  }

  .achievements {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-4);
    border: 2px solid var(--color-gold);
    border-radius: var(--radius-l);
    background: var(--color-surface);
  }

  .achievements h2 {
    font-size: 1.125rem;
  }

  .achievements ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .error {
    color: var(--color-danger-text);
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    width: 100%;
  }

  @media (prefers-reduced-motion: reduce) {
    .goal-fill {
      transition: none;
    }
  }
</style>
