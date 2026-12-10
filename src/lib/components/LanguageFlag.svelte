<!--
  A flag for a language code, from assets/flags/<code>.webp (4:3).
  `pt-br` uses pt-br.webp if it exists, otherwise pt.webp. Without a flag,
  nothing is shown (or the language code, with `fallback`).

  Flags are only a visual hint: the language name is always shown as text too.
-->
<script lang="ts" module>
  const files = import.meta.glob<string>('/assets/flags/*.webp', {
    eager: true,
    query: '?url',
    import: 'default'
  });

  const FLAGS = new Map(
    Object.entries(files).map(([path, url]) => [path.slice('/assets/flags/'.length, -'.webp'.length), url])
  );

  export function flagUrl(code: string): string | undefined {
    const lower = code.toLowerCase();
    return FLAGS.get(lower) ?? FLAGS.get(lower.split('-')[0] ?? '');
  }
</script>

<script lang="ts">
  interface Props {
    code: string;
    /** Height in CSS pixels; the width is 4/3 of it. */
    height?: number;
    /** Show the language code when there is no flag. */
    fallback?: boolean;
  }

  let { code, height = 24, fallback = false }: Props = $props();
  const url = $derived(flagUrl(code));
</script>

{#if url}
  <img class="flag" src={url} alt="" width={(height * 4) / 3} {height} />
{:else if fallback}
  <span class="flag code" style:--height="{height}px" aria-hidden="true">
    {code.split('-')[0]?.toUpperCase()}
  </span>
{/if}

<style>
  .flag {
    flex-shrink: 0;
    border-radius: 6px;
    box-shadow: 0 0 0 1px rgb(0 0 0 / 0.12);
    object-fit: cover;
  }

  .code {
    display: inline-grid;
    place-items: center;
    width: calc(var(--height) * 4 / 3);
    height: var(--height);
    background: var(--color-surface-sunken);
    color: var(--color-text-muted);
    font-size: calc(var(--height) / 2.2);
    font-weight: 800;
  }
</style>
