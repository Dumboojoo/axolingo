<!-- A sentence with one gap ("___") to type the missing word into. -->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';
  import { checkTypedAnswer } from '#lib/lesson/answer-check.ts';
  import SpecialCharacters from '../SpecialCharacters.svelte';
  import Prompt from './Prompt.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'fill_blank' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, context, disabled, onready }: Props = $props();
  let value = $state('');
  let input = $state<HTMLInputElement>();

  // The schema guarantees exactly one blank.
  const parts = $derived(exercise.sentence.split('___'));
  const before = $derived(parts[0] ?? '');
  const after = $derived(parts[1] ?? '');

  $effect(() => onready(value.trim() !== ''));

  $effect(() => {
    if (input && matchMedia('(pointer: fine)').matches) input.focus();
  });

  export function check(): CheckResult {
    const result = checkTypedAnswer(value, exercise.answers, context.targetLanguage);
    if (result.verdict === 'correct') return { verdict: 'correct' };
    return { verdict: result.verdict, solution: `${before}${result.solution}${after}` };
  }
</script>

<Prompt instruction={t('exercise.fill_blank')} />

<p class="sentence" lang={context.targetLanguage}>
  {before}<input
    bind:this={input}
    bind:value
    type="text"
    aria-label={t('exercise.fill_blank.input')}
    readonly={disabled}
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    enterkeyhint="done"
    size={Math.max(4, ...exercise.answers.map((answer) => answer.length)) + 1}
  />{after}
</p>

{#if exercise.hint}<p class="hint">{exercise.hint}</p>{/if}

<SpecialCharacters characters={context.specialCharacters} {input} {disabled} />

<style>
  .sentence {
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 2.4;
    overflow-wrap: anywhere;
  }

  input {
    max-width: 100%;
    margin-inline: var(--space-2);
    padding: 0 var(--space-2);
    border: 0;
    border-bottom: 3px solid var(--color-border-strong);
    border-radius: 0;
    background: transparent;
    color: var(--color-primary-text);
    font: inherit;
    text-align: center;
  }

  input:focus-visible {
    border-bottom-color: var(--color-brand);
    outline: none;
  }

  .hint {
    color: var(--color-text-muted);
    font-weight: 600;
  }
</style>
