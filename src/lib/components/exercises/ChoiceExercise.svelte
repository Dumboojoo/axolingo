<!-- Multiple choice. Keys 1–4 pick an option. -->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';
  import { shuffle } from '#lib/lesson/session.svelte.ts';
  import Prompt from './Prompt.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'choice' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, disabled, onready }: Props = $props();

  const options = $derived(shuffle(exercise.options));
  let selected = $state<string>();

  function select(option: string) {
    if (disabled) return;
    selected = option;
    onready(true);
  }

  export function check(): CheckResult {
    return selected === exercise.answer
      ? { verdict: 'correct' }
      : { verdict: 'wrong', solution: exercise.answer };
  }

  function onkeydown(event: KeyboardEvent) {
    if (disabled || event.ctrlKey || event.metaKey || event.altKey) return;
    const option = options[Number(event.key) - 1];
    if (option !== undefined && /^[1-9]$/.test(event.key)) {
      event.preventDefault();
      select(option);
    }
  }
</script>

<svelte:window {onkeydown} />

<Prompt instruction={t('exercise.choice')} text={exercise.prompt} />

<div class="options" role="radiogroup" aria-label={t('exercise.choice')}>
  {#each options as option, index (option)}
    {@const look = disabled
      ? option === exercise.answer
        ? 'right'
        : option === selected
          ? 'wrong'
          : ''
      : option === selected
        ? 'selected'
        : ''}
    <button
      type="button"
      role="radio"
      aria-checked={option === selected}
      class={['option', look]}
      disabled={disabled && option !== selected && option !== exercise.answer}
      onclick={() => select(option)}
    >
      <span class="key" aria-hidden="true">{index + 1}</span>
      <span class="label">{option}</span>
    </button>
  {/each}
</div>

<style>
  .options {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .option {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    min-height: 3.5rem;
    padding: var(--space-3) var(--space-4);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    box-shadow: 0 var(--press-depth) 0 var(--color-border-strong);
    color: var(--color-text);
    font: inherit;
    font-size: 1.125rem;
    font-weight: 700;
    text-align: start;
    cursor: pointer;
    transition: transform 80ms ease-out;
  }

  .option:active:not(:disabled) {
    transform: translateY(var(--press-depth));
    box-shadow: none;
  }

  .key {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 2px solid currentColor;
    border-radius: var(--radius-s);
    color: var(--color-text-muted);
    font-size: 0.875rem;
  }

  .label {
    overflow-wrap: anywhere;
  }

  .selected {
    border-color: var(--color-brand);
    background: var(--color-brand-soft);
    box-shadow: 0 var(--press-depth) 0 var(--color-brand);
    color: var(--color-primary-text);
  }

  .right {
    border-color: var(--color-success);
    background: var(--color-success-soft);
    box-shadow: 0 var(--press-depth) 0 var(--color-success);
  }

  .wrong {
    border-color: var(--color-danger);
    background: var(--color-danger-soft);
    box-shadow: 0 var(--press-depth) 0 var(--color-danger);
  }

  .option:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .right:disabled,
  .wrong:disabled {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .option {
      transition: none;
    }
  }
</style>
