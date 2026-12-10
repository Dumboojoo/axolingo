<script lang="ts">
  import '@fontsource-variable/nunito';
  import '../styles/tokens.css';
  import '../styles/base.css';
  import type { Snippet } from 'svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import { getDirection, getLanguage } from '#lib/i18n/index.ts';

  let { children }: { children: Snippet } = $props();

  // Keep <html lang="…" dir="…"> in sync with the selected language:
  // screen readers use `lang` for pronunciation, `dir` mirrors the layout for RTL languages.
  $effect(() => {
    document.documentElement.lang = getLanguage();
    document.documentElement.dir = getDirection();
  });
</script>

<AppHeader />

<main class="content">
  {@render children()}
</main>

<style>
  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    max-width: var(--content-width);
    margin-inline: auto;
    padding: var(--space-5) var(--space-4);
    padding-bottom: calc(var(--space-7) + env(safe-area-inset-bottom));
  }
</style>
