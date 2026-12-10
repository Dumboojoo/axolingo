<!--
  The bar at the bottom of a lesson: "Check" while answering, then green or red
  feedback with the correct solution and "Continue".
-->
<script lang="ts">
  import { t, type MessageKey } from '#lib/i18n/index.ts';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import type { CheckResult } from './exercises/types.ts';

  interface Props {
    /** undefined while answering. */
    result: CheckResult | undefined;
    ready: boolean;
    /** Which praise to show (1–4), picked by the lesson. */
    praise: number;
    canSkip: boolean;
    /** Title of a grammar tip for this exercise, shown after a mistake. */
    tipTitle?: string;
    isMatchPairs: boolean;
    oncheck: () => void;
    oncontinue: () => void;
    onskip: () => void;
    ontip: () => void;
  }

  let { result, ready, praise, canSkip, tipTitle, isMatchPairs, oncheck, oncontinue, onskip, ontip }: Props =
    $props();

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
        <span class="badge" aria-hidden="true">
          <Icon name={tone === 'wrong' ? 'close' : 'check'} size={28} />
        </span>
        <div class="text">
          <p class="heading">{heading}</p>
          {#if result.solution && result.verdict !== 'correct'}
            <p class="solution">{result.solution}</p>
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

  .badge {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    background: var(--color-surface);
    color: var(--accent);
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
