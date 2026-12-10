<!-- The instruction of an exercise and its text in a speech bubble. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { instruction, text, children }: { instruction: string; text?: string; children?: Snippet } = $props();
</script>

<h1 class="instruction">{instruction}</h1>
{#if text || children}
  <div class="bubble">
    {#if text}<p class="text">{text}</p>{/if}
    {@render children?.()}
  </div>
{/if}

<style>
  .instruction {
    font-size: clamp(1.375rem, 5vw, 1.75rem);
  }

  .bubble {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    align-self: flex-start;
    max-width: 100%;
    padding: var(--space-4) var(--space-5);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-l);
    background: var(--color-surface);
  }

  .text {
    font-size: 1.25rem;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
</style>
