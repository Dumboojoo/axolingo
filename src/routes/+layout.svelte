<script lang="ts">
  import '@fontsource-variable/nunito';
  import '../styles/tokens.css';
  import '../styles/base.css';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import AchievementToast from '#lib/components/AchievementToast.svelte';
  import AppHeader from '#lib/components/AppHeader.svelte';
  import { watchGame } from '#lib/game/live.svelte.ts';
  import { getDirection, getLanguage } from '#lib/i18n/index.ts';

  let { children }: { children: Snippet } = $props();

  onMount(watchGame);

  // Lessons use the whole screen, without the app header.
  const focus = $derived(page.route.id === '/lesson');

  // Keep <html lang="…" dir="…"> in sync with the selected language:
  // screen readers use `lang` for pronunciation, `dir` mirrors the layout for RTL languages.
  $effect(() => {
    document.documentElement.lang = getLanguage();
    document.documentElement.dir = getDirection();
  });
</script>

{#if focus}
  {@render children()}
{:else}
  <AppHeader />

  <main class="content">
    {@render children()}
  </main>

  <AchievementToast />
{/if}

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
