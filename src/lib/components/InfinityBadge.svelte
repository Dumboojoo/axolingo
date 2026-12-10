<!--
  The ∞ badge. Where other apps show how much energy you have left, Axolingo
  shows infinity: you can always keep learning.
-->
<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import Icon from './Icon.svelte';

  /** Compact: icon only (label still read by screen readers). */
  let { compact = false }: { compact?: boolean } = $props();
</script>

<span class={['badge', { compact }]} title={t('energy.unlimited')}>
  <Icon name="infinity" size={compact ? 26 : 22} />
  <span class={{ 'visually-hidden': compact }}>{t('energy.unlimited')}</span>
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-4);
    border-radius: var(--radius-full);
    background: var(--color-brand-soft);
    color: var(--color-primary-text);
    font-weight: 800;
  }

  .compact {
    padding: var(--space-1) var(--space-3);
  }
</style>
