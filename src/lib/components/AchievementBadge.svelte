<!-- One achievement: medal, title and description, with progress while locked. -->
<script lang="ts">
  import type { Achievement } from '#lib/game/achievements.ts';
  import { formatDate, t, type MessageKey } from '#lib/i18n/index.ts';
  import Icon from './Icon.svelte';

  interface Props {
    achievement: Achievement;
    done: boolean;
    /** Progress towards the target, shown while locked. */
    value?: number;
    unlockedAt?: number;
  }

  let { achievement, done, value, unlockedAt }: Props = $props();

  const title = $derived(t(`achievement.${achievement.family}.title` as MessageKey, { count: achievement.target }));
  const text = $derived(t(`achievement.${achievement.family}.text` as MessageKey, { count: achievement.target }));
  const showProgress = $derived(!done && value !== undefined && achievement.target > 1);
</script>

<div class={['badge', { done }]}>
  <span class="medal" aria-hidden="true">
    <Icon name={achievement.icon} size={24} />
  </span>
  <div class="body">
    <p class="title">
      {title}
      {#if !done}
        <span class="visually-hidden">({t('achievements.locked')})</span>
      {:else if unlockedAt}
        <span class="visually-hidden">({t('achievements.unlocked_on', { date: formatDate(new Date(unlockedAt), { dateStyle: 'medium' }) })})</span>
      {/if}
    </p>
    <p class="text">{text}</p>
    {#if showProgress}
      <div class="progress">
        <span class="track"><span class="fill" style:width="{((value ?? 0) / achievement.target) * 100}%"></span></span>
        <span class="count">{t('achievements.progress', { value: value ?? 0, target: achievement.target })}</span>
      </div>
    {:else if done && unlockedAt}
      <p class="date" aria-hidden="true">{formatDate(new Date(unlockedAt), { dateStyle: 'medium' })}</p>
    {/if}
  </div>
</div>

<style>
  .badge {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    text-align: start;
  }

  .medal {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    background: var(--color-disabled);
    box-shadow: 0 3px 0 var(--color-disabled-edge);
    color: var(--color-text-muted);
  }

  .done .medal {
    background: var(--color-gold);
    box-shadow: 0 3px 0 var(--color-gold-edge);
    color: #5a3a00;
  }

  .body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  .title {
    font-weight: 900;
  }

  .badge:not(.done) .title {
    color: var(--color-text-muted);
  }

  .text,
  .date {
    color: var(--color-text-muted);
    font-size: 0.9375rem;
  }

  .date {
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .progress {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-1);
  }

  .track {
    flex: 1;
    height: 0.5rem;
    overflow: hidden;
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--color-gold);
  }

  .count {
    color: var(--color-text-muted);
    font-size: 0.8125rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
</style>
