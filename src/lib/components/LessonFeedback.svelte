<!--
  The bar at the bottom of a lesson: "Check" while answering, then green or red
  feedback with the correct solution and "Continue". Axo reacts: a hop for a
  right answer, a comforting sway and a kind word for a wrong one.
-->
<script lang="ts">
  import { t, type MessageKey } from '#lib/i18n/index.ts';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';
  import type { CheckResult } from './exercises/types.ts';

  interface Props {
    /** undefined while answering. */
    result: CheckResult | undefined;
    ready: boolean;
    /** Which praise (1–4) or comfort (1–3) to show, picked by the lesson. */
    praise: number;
    /** Right answers in a row, shown from COMBO_SHOWN on. */
    combo: number;
    canSkip: boolean;
    /** Title of a grammar tip for this exercise, shown after a mistake. */
    tipTitle?: string;
    isMatchPairs: boolean;
    oncheck: () => void;
    oncontinue: () => void;
    onskip: () => void;
    ontip: () => void;
  }

  let { result, ready, praise, combo, canSkip, tipTitle, isMatchPairs, oncheck, oncontinue, onskip, ontip }: Props =
    $props();

  const COMBO_SHOWN = 3;

  let continueButton = $state<HTMLElement>();

  const tone = $derived(!result ? '' : result.verdict === 'wrong' ? 'wrong' : 'right');
  const heading = $derived.by((): string => {
    if (!result) return '';
    if (result.verdict === 'accent') return t('lesson.feedback.accent');
    if (result.verdict === 'typo') return t('lesson.feedback.typo');
    if (result.verdict === 'wrong') return t('lesson.feedback.wrong');
    if (isMatchPairs) return t('lesson.feedback.pairs');
    return t(`lesson.praise.${praise}` as MessageKey);
  });

  // Keyboard users continue with Enter: move focus to the button.
  $effect(() => {
    if (result && continueButton) continueButton.querySelector('button')?.focus();
  });
</script>

<footer class={['feedback', tone]}>
  <div class="inner">
    {#if result}
      <div class="message" role="status">
        <div class="axo">
          <Mascot mood={tone === 'wrong' ? 'comfort' : 'happy'} width={88} />
          <span class="badge" aria-hidden="true">
            <Icon name={tone === 'wrong' ? 'close' : 'check'} size={20} />
          </span>
        </div>
        <div class="text">
          <p class="heading">
            {heading}
            {#if tone === 'right' && combo >= COMBO_SHOWN}
              <span class="combo"><Icon name="bolt" size={16} />{t('lesson.combo', { count: combo })}</span>
            {/if}
          </p>
          {#if result.solution && result.verdict !== 'correct'}
            <p class="solution">{result.solution}</p>
          {/if}
          {#if tone === 'wrong'}
            <p class="comfort">{t(`lesson.comfort.${((praise - 1) % 3) + 1}` as MessageKey)}</p>
          {/if}
          {#if tipTitle && tone === 'wrong'}
            <button type="button" class="tip" onclick={ontip}>
              <Icon name="book" size={18} />
              {t('lesson.feedback.tip', { title: tipTitle })}
            </button>
          {/if}
        </div>
      </div>
      <div class="action" bind:this={continueButton}>
        <Button variant={tone === 'wrong' ? 'danger' : 'success'} wide onclick={oncontinue}>
          {t('lesson.continue')}
        </Button>
      </div>
    {:else}
      {#if canSkip}
        <div class="action">
          <Button variant="secondary" wide onclick={onskip}>{t('lesson.skip')}</Button>
        </div>
      {/if}
      <div class="action">
        <Button variant="success" wide disabled={!ready} onclick={oncheck}>{t('lesson.check')}</Button>
      </div>
    {/if}
  </div>
</footer>

<style>
  .feedback {
    position: sticky;
    bottom: 0;
    z-index: 5;
    border-top: 2px solid var(--color-border);
    background: var(--color-bg);
    padding-bottom: env(safe-area-inset-bottom);
  }

  .right {
    border-top-color: transparent;
    background: var(--color-success-soft);
    --accent: var(--color-success);
    --accent-text: var(--color-success-text);
  }

  .wrong {
    border-top-color: transparent;
    background: var(--color-danger-soft);
    --accent: var(--color-danger);
    --accent-text: var(--color-danger-text);
  }

  .inner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    max-width: var(--content-width);
    margin-inline: auto;
    padding: var(--space-4);
  }

  .message {
    display: flex;
    flex: 1 1 18rem;
    align-items: flex-start;
    gap: var(--space-3);
    color: var(--accent-text);
  }

  .axo {
    position: relative;
    flex-shrink: 0;
    width: 5.5rem;
  }

  .badge {
    position: absolute;
    right: -0.25rem;
    bottom: -0.25rem;
    display: grid;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    border: 2px solid var(--color-surface);
    border-radius: 50%;
    background: var(--accent);
    color: #ffffff;
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .heading {
    font-size: 1.25rem;
    font-weight: 900;
  }

  .combo {
    display: inline-flex;
    align-items: center;
    gap: 0.125rem;
    margin-inline-start: var(--space-2);
    padding: 0.125rem var(--space-2);
    border-radius: var(--radius-full);
    background: var(--color-surface);
    color: var(--color-flame-text);
    font-size: 0.875rem;
    vertical-align: 0.15em;
    white-space: nowrap;
  }

  .comfort {
    color: var(--color-text-muted);
    font-weight: 700;
  }

  .solution {
    color: var(--color-text);
    font-size: 1.0625rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .tip {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: var(--space-2);
    margin-top: var(--space-1);
    padding: var(--space-1) var(--space-3);
    border: 2px solid currentColor;
    border-radius: var(--radius-full);
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .action {
    flex: 1 1 12rem;
  }

  @media (min-width: 40rem) {
    .action {
      flex: 0 0 13rem;
    }
  }
</style>
