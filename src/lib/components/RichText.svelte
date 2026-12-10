<!--
  Renders the markup of grammar explanations (**bold**, *italic*, line breaks,
  paragraphs) as real elements. Course text never becomes HTML, so it can't
  inject anything (see #lib/lesson/rich-text.ts).
-->
<script lang="ts">
  import { parseRichText, type Inline } from '#lib/lesson/rich-text.ts';

  let { text }: { text: string } = $props();
  const paragraphs = $derived(parseRichText(text));
</script>

{#snippet inline(nodes: Inline[])}
  {#each nodes as node, index (index)}
    {#if node.type === 'text'}{node.text}{:else if node.type === 'break'}<br />{:else if node.type === 'bold'}<strong
        >{@render inline(node.children)}</strong
      >{:else}<em>{@render inline(node.children)}</em>{/if}
  {/each}
{/snippet}

<div class="rich-text">
  {#each paragraphs as paragraph, index (index)}
    <p>{@render inline(paragraph.children)}</p>
  {/each}
</div>

<style>
  .rich-text {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    line-height: 1.6;
  }

  strong {
    font-weight: 800;
    color: var(--color-primary-text);
  }
</style>
