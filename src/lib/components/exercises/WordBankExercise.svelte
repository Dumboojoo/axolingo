<!--
  Build the answer from word tiles. Tapping a tile moves it into the answer
  line; tapping it there moves it back. Backspace removes the last tile.
-->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';
  import { sameText } from '#lib/lesson/answer-check.ts';
  import { shuffle } from '#lib/lesson/session.svelte.ts';
  import Prompt from './Prompt.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'word_bank' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, context, disabled, onready }: Props = $props();

  /** Tiles with a stable id, because the same word can appear twice. */
  const tiles = $derived(shuffle(exercise.tiles.map((text, id) => ({ id, text }))));
  /** Ids of the tiles in the answer line, in order. */
  let placed = $state<number[]>([]);

  const placedTiles = $derived(placed.map((id) => tiles.find((tile) => tile.id === id)!));

  $effect(() => onready(placed.length > 0));

  function place(id: number) {
    if (!disabled && !placed.includes(id)) placed = [...placed, id];
  }

  function remove(id: number) {
    if (!disabled) placed = placed.filter((other) => other !== id);
  }

  export function check(): CheckResult {
    const answer = placedTiles.map((tile) => tile.text).join(' ');
    return sameText(answer, exercise.answer, context.targetLanguage)
      ? { verdict: 'correct' }
      : { verdict: 'wrong', solution: exercise.answer };
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Backspace' && !disabled && placed.length > 0) {
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      event.preventDefault();
      placed = placed.slice(0, -1);
    }
  }
</script>

<svelte:window {onkeydown} />

<Prompt instruction={t('exercise.word_bank')} text={exercise.prompt} />

<div class="line" role="group" aria-label={t('exercise.word_bank.answer')} lang={context.targetLanguage}>
  {#each placedTiles as tile (tile.id)}
    <button type="button" class="tile" {disabled} onclick={() => remove(tile.id)}>{tile.text}</button>
  {/each}
</div>

<div class="bank" role="group" aria-label={t('exercise.word_bank.tiles')} lang={context.targetLanguage}>
  {#each tiles as tile (tile.id)}
    {#if placed.includes(tile.id)}
      <!-- Keeps the gap where the tile was, so the other tiles don't jump around. -->
      <span class="tile placeholder" aria-hidden="true">{tile.text}</span>
    {:else}
      <button type="button" class="tile" {disabled} onclick={() => place(tile.id)}>{tile.text}</button>
    {/if}
  {/each}
</div>

<style>
  .line {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: var(--space-2);
    min-height: 7rem;
    padding: var(--space-2) 0;
    /* Two ruled lines to write on */
    background: repeating-linear-gradient(
      to bottom,
      transparent 0,
      transparent calc(3.5rem - 2px),
      var(--color-border-strong) calc(3.5rem - 2px),
      var(--color-border-strong) 3.5rem
    );
  }

  .bank {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2);
    padding-top: var(--space-4);
  }

  .tile {
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-4);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    box-shadow: 0 3px 0 var(--color-border-strong);
    color: var(--color-text);
    font: inherit;
    font-size: 1.125rem;
    font-weight: 600;
    cursor: pointer;
  }

  button.tile:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: none;
  }

  button.tile:disabled {
    cursor: default;
  }

  .placeholder {
    border-color: transparent;
    background: var(--color-surface-sunken);
    box-shadow: none;
    color: transparent;
  }
</style>
