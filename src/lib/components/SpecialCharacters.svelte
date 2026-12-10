<!--
  Buttons for letters that are hard to type on many keyboards (ñ, é, ¿ …).
  Inserts the character at the cursor of the given input.
-->
<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  interface Props {
    characters: readonly string[];
    input: HTMLInputElement | undefined;
    disabled?: boolean;
  }

  let { characters, input, disabled = false }: Props = $props();

  function insert(character: string) {
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.setRangeText(character, start, end, 'end');
    // Tell Svelte's bind:value about the change.
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  }
</script>

{#if characters.length > 0}
  <div class="characters">
    {#each characters as character (character)}
      <button
        type="button"
        {disabled}
        aria-label={t('exercise.special_character', { character })}
        onmousedown={(event) => event.preventDefault()}
        onclick={() => insert(character)}
      >
        {character}
      </button>
    {/each}
  </div>
{/if}

<style>
  .characters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  button {
    min-width: 2.5rem;
    height: 2.5rem;
    padding: 0 var(--space-2);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-s);
    background: var(--color-surface);
    box-shadow: 0 2px 0 var(--color-border-strong);
    color: var(--color-text);
    font: inherit;
    font-size: 1.125rem;
    font-weight: 700;
    cursor: pointer;
  }

  button:active:not(:disabled) {
    transform: translateY(2px);
    box-shadow: none;
  }
</style>
