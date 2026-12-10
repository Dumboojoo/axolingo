<!-- The screen after a lesson: how it went, then continue or practise again. -->
<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { SessionStats } from '#lib/lesson/session.svelte.ts';
  import Button from './Button.svelte';
  import Mascot from './Mascot.svelte';

  interface Props {
    stats: SessionStats;
    durationMs: number;
    kind: 'lesson' | 'checkpoint' | 'review';
    /** Words and grammar topics practised (graded for spaced repetition). */
    practised: number;
    saveFailed: boolean;
    oncontinue: () => void;
    /** "Practise again", or for reviews "Keep reviewing". Hidden when not given. */
    onagain?: () => void;
    againLabel?: string;
  }

  let { stats, durationMs, kind, practised, saveFailed, oncontinue, onagain, againLabel }: Props = $props();

  const titles = { lesson: 'result.lesson', checkpoint: 'result.checkpoint', review: 'result.review' } as const;

  const percent = $derived(Math.round(stats.accuracy * 100));
  const perfect = $derived(stats.mistakes === 0 && stats.skipped < stats.exercises);
  const minutes = $derived(Math.floor(durationMs / 60_000));
  const seconds = $derived(String(Math.floor((durationMs % 60_000) / 1000)).padStart(2, '0'));

  let heading = $state<HTMLElement>();
  $effect(() => heading?.focus());
</script>

<section class="result">
  <Mascot pose="wave" width={260} />

  <h1 tabindex="-1" bind:this={heading}>{t(titles[kind])}</h1>
  {#if perfect}<p class="perfect">{t('result.perfect')}</p>{/if}

  <dl class="stats">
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

  {#if practised > 0 && !saveFailed}
    <p class="practised">{t('result.practised', { count: practised })}</p>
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
    width: min(28rem, 100%);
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
    margin-top: calc(var(--space-2) * -1);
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

  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-3);
    width: 100%;
    margin: 0;
  }

  .stat {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 2px solid var(--accent);
    border-radius: var(--radius-m);
    background: var(--accent);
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
</style>
