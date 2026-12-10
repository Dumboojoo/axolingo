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
    | 'refresh'
    | 'close'
    | 'lock'
    | 'star'
    | 'trophy'
    | 'speaker'
    | 'book'
    | 'snail'
    | 'chart'
    | 'flame'
    | 'snowflake'
    | 'bolt'
    | 'target';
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
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'lock'}
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  {:else if name === 'star'}
    <path
      d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"
      fill="currentColor"
    />
  {:else if name === 'trophy'}
    <path d="M7 4h10v5a5 5 0 0 1-10 0Z" fill="currentColor" />
    <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v3M8 20h8M9.5 17h5" />
  {:else if name === 'speaker'}
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  {:else if name === 'book'}
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z" />
    <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
  {:else if name === 'snail'}
    <!-- for "play slowly" -->
    <circle cx="11" cy="11.5" r="5.5" />
    <path d="M11 11.5a2 2 0 1 0-2-2" />
    <path d="M3 18h13.5a3.5 3.5 0 0 0 3.5-3.5V10M18.5 6.5 17.5 4M21 7.5l1.5-2" />
  {:else if name === 'chart'}
    <!-- three rising bars -->
    <path d="M5 20v-6M12 20V9M19 20V4" />
  {:else if name === 'flame'}
    <path
      d="M12 21.5c-4 0-6.5-2.8-6.5-6.3 0-3.2 2-5.3 3.6-7.3.6 1.7 1.5 2.7 2.6 3.1-.4-3.4.9-6.3 3.3-8.5.2 3.1 1.6 5 3 6.9 1 1.4 1.5 3 1.5 4.8 0 4.3-3 7.3-7.5 7.3Z"
      fill="currentColor"
    />
    <path d="M12 21c-1.8 0-3-1.3-3-3 0-1.6 1-2.7 2.1-3.8.3 1 .8 1.6 1.5 1.9.6-.9 1.2-1.7 1.4-2.8 1 1.2 1 2.5 1 3.6 0 2.4-1.2 4.1-3 4.1Z" fill="var(--flame-core, #ffe08a)" stroke="none" />
  {:else if name === 'snowflake'}
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
  {:else if name === 'bolt'}
    <path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6Z" fill="currentColor" />
  {:else if name === 'target'}
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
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
