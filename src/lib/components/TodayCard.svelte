<!--
  Today at a glance: daily goal ring, the flame and the last 7 days. The
  detailed version (statistics page) also explains the streak freezes.
-->
<script lang="ts">
  import { FREEZE_COST, MAX_FREEZES } from '#lib/game/streak.ts';
  import type { GameState } from '#lib/game/state.ts';
  import { formatDate, formatNumber, t } from '#lib/i18n/index.ts';
  import { dayToDate } from '#lib/stats/days.ts';
  import Icon from './Icon.svelte';

  interface Props {
    game: GameState;
    goal: number;
    detailed?: boolean;
  }

  let { game, goal, detailed = false }: Props = $props();

  const RADIUS = 26;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const share = $derived(Math.min(1, game.xpToday / goal));
  const reached = $derived(game.xpToday >= goal);
  const streakText = $derived(
    game.streak.activeToday
      ? t('game.streak.safe')
      : game.streak.current > 0
        ? t('game.streak.at_risk')
        : t('game.streak.none')
  );
</script>

<section class="today" aria-labelledby="today-title">
  <div class="top">
    <svg class="ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle class="ring-track" cx="32" cy="32" r={RADIUS} />
      <circle
        class={['ring-fill', { reached }]}
        cx="32"
        cy="32"
        r={RADIUS}
        stroke-dasharray={CIRCUMFERENCE}
        stroke-dashoffset={CIRCUMFERENCE * (1 - share)}
      />
    </svg>
    <span class={['ring-icon', { reached }]} aria-hidden="true">
      <Icon name={reached ? 'check' : 'target'} size={24} />
    </span>

    <div class="summary">
      <h2 id="today-title">{reached ? t('game.goal.done') : t('game.goal.title')}</h2>
      <p class="goal-value">{t('game.goal.progress', { xp: game.xpToday, goal })}</p>
      <p class={['streak', { lit: game.streak.activeToday }]}>
        <Icon name="flame" size={20} />
        <strong>{t('game.streak.days', { count: game.streak.current })}</strong>
      </p>
      <p class="hint">{streakText}</p>
    </div>
  </div>

  <div class="week">
    <h3 class="visually-hidden">{t('game.week')}</h3>
    <ol>
      {#each game.week as { day, state }, index (day)}
        {@const date = dayToDate(day)}
        <li
          class={[state, { current: index === game.week.length - 1 }]}
          aria-label={t(`game.day.${state}`, { day: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }) })}
        >
          <span class="dot" aria-hidden="true">
            {#if state === 'active'}<Icon name="flame" size={18} />{:else if state === 'frozen'}<Icon name="snowflake" size={18} />{/if}
          </span>
          <span class="weekday" aria-hidden="true">{formatDate(date, { weekday: 'narrow' })}</span>
        </li>
      {/each}
    </ol>
  </div>

  {#if detailed}
    <div class="details">
      <p class="freezes">
        <Icon name="snowflake" size={20} />
        <strong>{t('game.freeze.title')}</strong>
        <span>{t('game.freeze.count', { count: game.freezes, max: MAX_FREEZES })}</span>
      </p>
      <p class="next-freeze">
        {game.freezeXpLeft > 0 ? t('game.freeze.next', { xp: game.freezeXpLeft }) : t('game.freeze.full')}
      </p>
      <p class="muted small">{t('game.freeze.explain', { cost: FREEZE_COST, max: MAX_FREEZES })}</p>
      <p class="muted small">
        {t('game.streak.longest', { count: game.streak.longest })} · {t('game.total_xp')}: {formatNumber(game.totalXp)}
      </p>
    </div>
  {/if}
</section>

<style>
  .today {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-5);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-l);
    background: var(--color-surface);
    box-shadow: 0 4px 0 var(--color-border);
  }

  .top {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .ring {
    flex-shrink: 0;
    width: 5rem;
    height: 5rem;
    transform: rotate(-90deg);
  }

  .ring-track,
  .ring-fill {
    fill: none;
    stroke-width: 8;
  }

  .ring-track {
    stroke: var(--color-surface-sunken);
  }

  .ring-fill {
    stroke: var(--color-primary);
    stroke-linecap: round;
    transition: stroke-dashoffset 600ms ease-out;
  }

  .ring-fill.reached {
    stroke: var(--color-success);
  }

  .ring-icon {
    position: absolute;
    inset-inline-start: 0;
    display: grid;
    place-items: center;
    width: 5rem;
    height: 5rem;
    color: var(--color-primary-text);
  }

  .ring-icon.reached {
    color: var(--color-success-text);
  }

  .summary {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  h2 {
    font-size: 1.25rem;
  }

  .goal-value {
    color: var(--color-text-muted);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .streak {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin-top: var(--space-1);
    color: var(--color-text-muted);
  }

  .streak.lit {
    color: var(--color-flame-text);
  }

  .streak.lit :global(svg) {
    color: var(--color-flame);
  }

  .hint {
    color: var(--color-text-muted);
    font-size: 0.9375rem;
  }

  .week ol {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .week li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
  }

  .dot {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 2px dashed var(--color-border-strong);
    border-radius: 50%;
  }

  .active .dot {
    border: 0;
    background: var(--color-flame);
    color: #ffffff;
  }

  .frozen .dot {
    border: 0;
    background: var(--color-brand-soft);
    color: var(--color-primary-text);
  }

  .weekday {
    color: var(--color-text-muted);
    font-size: 0.8125rem;
    font-weight: 800;
  }

  .current .weekday {
    color: var(--color-text);
  }

  .details {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding-top: var(--space-3);
    border-top: 2px solid var(--color-border);
  }

  .freezes {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
  }

  .next-freeze {
    font-weight: 700;
  }

  .freezes :global(svg) {
    color: var(--color-primary-text);
  }

  .muted {
    color: var(--color-text-muted);
  }

  .small {
    font-size: 0.9375rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .ring-fill {
      transition: none;
    }
  }
</style>
