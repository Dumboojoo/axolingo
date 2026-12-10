<!-- Page heading with a back link in front of it. -->
<script lang="ts">
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';
  import Icon from './Icon.svelte';

  let { title, back = resolve('/') }: { title: string; back?: string } = $props();
</script>

<div class="title-row">
  <a class="back" href={back}>
    <Icon name="back" />
    <span class="visually-hidden">{t('nav.back')}</span>
  </a>
  <h1>{title}</h1>
</div>

<style>
  .title-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  h1 {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .back {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--radius-m);
    color: var(--color-text-muted);
  }

  .back:hover {
    background: var(--color-surface-sunken);
    color: var(--color-text);
  }
</style>
