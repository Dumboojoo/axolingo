<!-- Top bar: app name on the start side, ∞ badge, statistics and settings on the end side. -->
<script lang="ts">
  import { resolve } from '$app/paths';
  import appIconUrl from '#assets/app-icon.webp';
  import { gameState } from '#lib/game/live.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import Icon from './Icon.svelte';
  import InfinityBadge from './InfinityBadge.svelte';
</script>

<header class="header">
  <a class="brand" href={resolve('/')}>
    <img class="brand-mark" src={appIconUrl} alt="" width="128" height="128" />
    {t('app.name')}
  </a>

  <div class="actions">
    <InfinityBadge compact />
    {#if gameState()}
      {@const streak = gameState()!.streak}
      <a
        class={['flame', { lit: streak.activeToday }]}
        href={resolve('/stats')}
        aria-label={t('nav.streak', { count: streak.current })}
        title={t('nav.streak', { count: streak.current })}
      >
        <Icon name="flame" size={22} />{streak.current}
      </a>
    {/if}
    <a class="icon-link" href={resolve('/stats')} aria-label={t('nav.stats')} title={t('nav.stats')}>
      <Icon name="chart" />
    </a>
    <a class="icon-link" href={resolve('/settings')} aria-label={t('nav.settings')} title={t('nav.settings')}>
      <Icon name="settings" />
    </a>
  </div>
</header>

<style>
  .header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-3) var(--space-4);
    padding-top: calc(var(--space-3) + env(safe-area-inset-top));
    background: color-mix(in srgb, var(--color-bg) 88%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 2px solid var(--color-border);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text);
    font-size: 1.375rem;
    font-weight: 900;
    text-decoration: none;
  }

  .brand-mark {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: var(--radius-s);
    box-shadow: 0 3px 0 var(--color-navy);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .icon-link {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--radius-m);
    color: var(--color-text-muted);
  }

  .flame {
    display: inline-flex;
    align-items: center;
    gap: 0.125rem;
    min-height: 2.75rem;
    padding-inline: var(--space-2);
    border-radius: var(--radius-m);
    color: var(--color-text-muted);
    font-weight: 900;
    text-decoration: none;
  }

  .flame.lit {
    color: var(--color-flame-text);
  }

  .flame.lit :global(svg) {
    color: var(--color-flame);
  }

  .flame:hover,
  .icon-link:hover {
    background: var(--color-surface-sunken);
    color: var(--color-text);
  }
</style>
