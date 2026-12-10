<!--
  Simple line icons, drawn for Axolingo. They use `currentColor`, so they take
  the text colour of their parent. Icons are decorative (aria-hidden): give the
  surrounding button or link an accessible label instead.
-->
<script lang="ts" module>
  export type IconName =
    | 'settings'
    | 'back'
    | 'check'
    | 'infinity'
    | 'plus'
    | 'file'
    | 'folder'
    | 'link'
    | 'trash'
    | 'refresh';
</script>

<script lang="ts">
  let { name, size = 24 }: { name: IconName; size?: number } = $props();
</script>

<svg
  class={{ directional: name === 'back' }}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'settings'}
    <!-- two sliders -->
    <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
    <circle cx="16" cy="7" r="2.5" />
    <circle cx="10" cy="17" r="2.5" />
  {:else if name === 'back'}
    <path d="M15 5l-7 7 7 7" />
  {:else if name === 'check'}
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'file'}
    <!-- a page with a folded corner -->
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5" />
  {:else if name === 'folder'}
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
  {:else if name === 'link'}
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  {:else if name === 'trash'}
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  {:else if name === 'refresh'}
    <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" />
  {:else if name === 'infinity'}
    <path
      d="M12 12C10 9.5 8.2 8 6.2 8a4 4 0 0 0 0 8c2 0 3.8-1.5 5.8-4Zm0 0c2 2.5 3.8 4 5.8 4a4 4 0 0 0 0-8c-2 0-3.8 1.5-5.8 4Z"
    />
  {/if}
</svg>

<style>
  svg {
    flex-shrink: 0;
  }

  /* Arrows point the other way in right-to-left languages. */
  :global([dir='rtl']) .directional {
    transform: scaleX(-1);
  }
</style>
