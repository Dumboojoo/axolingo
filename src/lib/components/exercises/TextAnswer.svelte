<!-- A text field for typed answers, with special-character buttons below it. -->
<script lang="ts">
  import SpecialCharacters from '../SpecialCharacters.svelte';

  interface Props {
    value: string;
    placeholder: string;
    label: string;
    characters: readonly string[];
    disabled: boolean;
    lang?: string;
  }

  let { value = $bindable(), placeholder, label, characters, disabled, lang }: Props = $props();
  let input = $state<HTMLInputElement>();

  $effect(() => {
    // Ready to type right away (not on touch screens, where the keyboard would cover the exercise).
    if (input && matchMedia('(pointer: fine)').matches) input.focus();
  });
</script>

<div class="answer">
  <input
    bind:this={input}
    bind:value
    type="text"
    {placeholder}
    aria-label={label}
    {lang}
    readonly={disabled}
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    enterkeyhint="done"
  />
  <SpecialCharacters {characters} {input} {disabled} />
</div>

<style>
  .answer {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  input {
    width: 100%;
    min-height: 3.5rem;
    padding: var(--space-3) var(--space-4);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    font: inherit;
    font-size: 1.25rem;
  }

  input:focus-visible {
    border-color: var(--color-brand);
    outline: none;
  }

  input[readonly] {
    color: var(--color-text-muted);
  }
</style>
