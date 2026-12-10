<!--
  A notification for achievements unlocked outside a lesson (the result screen
  shows the others), for example after importing a course of your own.
  Stays until closed; a link leads to all achievements.
-->
<script lang="ts">
  import { resolve } from '$app/paths';
  import { liveQuery } from 'dexie';
  import { onMount } from 'svelte';
  import { getDatabase } from '#lib/db/database.ts';
  import { markSeen } from '#lib/db/game.ts';
  import { ACHIEVEMENTS, type Achievement } from '#lib/game/achievements.ts';
  import { unlockAchievements } from '#lib/game/state.ts';
  import { t, type MessageKey } from '#lib/i18n/index.ts';
  import { getDailyGoal } from '#lib/stores/preferences.svelte.ts';
  import Icon from './Icon.svelte';

  /** Shown at most this many by name; the rest are on the statistics page. */
  const SHOWN = 3;

  let unseen = $state.raw<Achievement[]>([]);

  onMount(() => {
    // Achievements reached in a way no screen announces (a lower daily goal, an update).
    void unlockAchievements(getDailyGoal()).catch((error) => console.error(error));
    const subscription = liveQuery(() => getDatabase().achievements.filter((record) => !record.seen).toArray()).subscribe({
      next: (records) => {
        const ids = new Set(records.map((record) => record.id));
        unseen = ACHIEVEMENTS.filter((achievement) => ids.has(achievement.id));
      },
      error: (error) => console.error(error)
    });
    return () => subscription.unsubscribe();
  });

  function dismiss() {
    void markSeen(unseen.map((achievement) => achievement.id));
  }

  const title = (achievement: Achievement) =>
    t(`achievement.${achievement.family}.title` as MessageKey, { count: achievement.target });
</script>

{#if unseen.length > 0}
  <div class="toast" role="status">
    <span class="medal" aria-hidden="true"><Icon name={unseen[0]!.icon} size={24} /></span>
    <div class="body">
      <p class="label">{t('result.achievements', { count: unseen.length })}</p>
      <p class="names">
        {unseen
          .slice(0, SHOWN)
          .map(title)
          .join(' · ')}{unseen.length > SHOWN ? ' …' : ''}
      </p>
      <a href={resolve('/stats')} onclick={dismiss}>{t('achievements.show')}</a>
    </div>
    <button type="button" class="close" onclick={dismiss} aria-label={t('common.close')}>
      <Icon name="close" size={20} />
    </button>
  </div>
{/if}

<style>
  .toast {
    position: fixed;
    inset-inline: var(--space-4);
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
    z-index: 30;
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    max-width: 26rem;
    margin-inline: auto;
    padding: var(--space-4);
    border: 2px solid var(--color-gold);
    border-radius: var(--radius-l);
    background: var(--color-surface);
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.18);
    animation: rise 300ms ease-out;
  }

  .medal {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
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

  .label {
    font-weight: 900;
  }

  .names {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  a {
    align-self: flex-start;
    color: var(--color-primary-text);
    font-weight: 800;
  }

  .close {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin: calc(var(--space-2) * -1);
    border: 0;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .close:hover {
    background: var(--color-surface-sunken);
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(1rem);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast {
      animation: none;
    }
  }
</style>
