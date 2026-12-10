<!--
  A course's icon. Until the icon image is loaded, or if the course has none,
  it shows the flag of the language being learned, or else its code (e.g. "ES").
-->
<script lang="ts">
  import { flagUrl } from './LanguageFlag.svelte';

  interface Props {
    /** The icon image, or a promise for it (e.g. while it loads from the database). */
    icon?: Blob | Promise<Blob | undefined>;
    /** Language being learned; shown when there is no icon. */
    language: string;
    size?: number;
  }

  let { icon, language, size = 56 }: Props = $props();
  let url = $state<string>();

  $effect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;
    Promise.resolve(icon).then((blob) => {
      if (!blob || cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      url = objectUrl;
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      url = undefined;
    };
  });
</script>

<span class="icon" style:--size="{size}px" aria-hidden="true">
  {#if url}
    <img src={url} alt="" width={size} height={size} />
  {:else if flagUrl(language)}
    <img src={flagUrl(language)} alt="" width={size} height={size} />
  {:else}
    {language.split('-')[0]?.toUpperCase()}
  {/if}
</span>

<style>
  .icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: var(--size);
    height: var(--size);
    overflow: hidden;
    border-radius: calc(var(--size) / 4);
    background: var(--color-brand);
    box-shadow: 0 3px 0 var(--color-navy);
    color: #ffffff;
    font-size: calc(var(--size) / 2.6);
    font-weight: 900;
    letter-spacing: 0.03em;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
