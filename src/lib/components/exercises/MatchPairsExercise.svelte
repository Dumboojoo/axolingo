<!--
  Match words to their translations. Pick one on each side; matched pairs turn
  green, a wrong match flashes red. Keys: 1–n for the left column, then the
  next numbers for the right column (0 = 10).
-->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';
  import { shuffle } from '#lib/lesson/session.svelte.ts';
  import { speak } from '#lib/lesson/speech.ts';
  import Prompt from './Prompt.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'match_pairs' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, context, disabled, onready }: Props = $props();

  type Side = 'left' | 'right';
  interface Card {
    pair: number;
    text: string;
  }

  const left = $derived(shuffle(exercise.pairs.map(([text], pair) => ({ pair, text }))));
  const right = $derived(shuffle(exercise.pairs.map(([, text], pair) => ({ pair, text }))));

  let selected = $state<{ left?: number; right?: number }>({});
  let matched = $state<number[]>([]);
  let wrong = $state<{ left?: number; right?: number }>({});
  let mistakes = 0;

  function pick(side: Side, card: Card) {
    if (disabled || matched.includes(card.pair)) return;
    if (side === 'left') speak(card.text, context.targetLanguage);
    selected = { ...selected, [side]: card.pair };

    const { left: l, right: r } = selected;
    if (l === undefined || r === undefined) return;
    if (l === r) {
      matched = [...matched, l];
      if (matched.length === exercise.pairs.length) onready(true);
    } else {
      mistakes++;
      wrong = { left: l, right: r };
      setTimeout(() => (wrong = {}), 600);
    }
    selected = {};
  }

  export function check(): CheckResult {
    return { verdict: 'correct', mistakes };
  }

  function onkeydown(event: KeyboardEvent) {
    if (disabled || !/^[0-9]$/.test(event.key)) return;
    if ((event.target as HTMLElement).tagName === 'INPUT') return;
    const number = event.key === '0' ? 10 : Number(event.key);
    const card = number <= left.length ? left[number - 1] : right[number - left.length - 1];
    if (card) {
      event.preventDefault();
      pick(number <= left.length ? 'left' : 'right', card);
    }
  }

  function stateOf(side: Side, card: Card): string {
    if (matched.includes(card.pair)) return 'matched';
    if (wrong[side] === card.pair) return 'wrong';
    if (selected[side] === card.pair) return 'selected';
    return '';
  }
</script>

<svelte:window {onkeydown} />

<Prompt instruction={t('exercise.match_pairs')} />

<div class="columns">
  {#each [{ side: 'left' as const, cards: left, offset: 0, lang: context.targetLanguage }, { side: 'right' as const, cards: right, offset: left.length, lang: context.sourceLanguage }] as column (column.side)}
    <div class="column" lang={column.lang}>
      {#each column.cards as card, index (card.pair)}
        {@const cardState = stateOf(column.side, card)}
        <button
          type="button"
          class={['card', cardState]}
          disabled={disabled || cardState === 'matched'}
          aria-pressed={cardState === 'selected'}
          onclick={() => pick(column.side, card)}
        >
          <span class="key" aria-hidden="true">{(column.offset + index + 1) % 10}</span>
          <span class="label">{card.text}</span>
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }

  .column {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .card {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 3.5rem;
    padding: var(--space-2) var(--space-3);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    box-shadow: 0 var(--press-depth) 0 var(--color-border-strong);
    color: var(--color-text);
    font: inherit;
    font-size: 1.0625rem;
    font-weight: 700;
    text-align: start;
    cursor: pointer;
    transition:
      transform 80ms ease-out,
      opacity 300ms;
  }

  .card:active:not(:disabled) {
    transform: translateY(var(--press-depth));
    box-shadow: none;
  }

  .key {
    flex-shrink: 0;
    width: 1.25rem;
    color: var(--color-text-muted);
    font-size: 0.8125rem;
    text-align: center;
  }

  .label {
    overflow-wrap: anywhere;
  }

  .selected {
    border-color: var(--color-brand);
    background: var(--color-brand-soft);
    box-shadow: 0 var(--press-depth) 0 var(--color-brand);
  }

  .wrong {
    border-color: var(--color-danger);
    background: var(--color-danger-soft);
    box-shadow: 0 var(--press-depth) 0 var(--color-danger);
    animation: shake 300ms;
  }

  .matched {
    border-color: var(--color-success);
    background: var(--color-success-soft);
    box-shadow: none;
    opacity: 0.5;
    cursor: default;
  }

  @keyframes shake {
    25% {
      transform: translateX(-4px);
    }
    75% {
      transform: translateX(4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .card {
      transition: none;
    }

    .wrong {
      animation: none;
    }
  }
</style>
