<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import Mascot from '#lib/components/Mascot.svelte';
  import { t } from '#lib/i18n/index.ts';

  const notFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{t(notFound ? 'error.not_found.title' : 'error.generic.title')} · {t('app.name')}</title>
</svelte:head>

<Card>
  <Mascot pose="wave" width={260} />
  <h1>{t(notFound ? 'error.not_found.title' : 'error.generic.title')}</h1>
  {#if notFound}
    <p>{t('error.not_found.text')}</p>
  {/if}
  <Button href={resolve('/')}>{t('error.back_home')}</Button>
</Card>
