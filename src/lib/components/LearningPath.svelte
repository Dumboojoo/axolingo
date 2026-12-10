<!--
  The learning path of a course: each unit as a coloured banner, followed by
  its lessons as round nodes on a winding path and a checkpoint at the end.
  Tapping a node opens a small card to start it.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { t, type MessageKey } from '#lib/i18n/index.ts';
  import { CHECKPOINT, progressKey, type PathNode, type PathUnit } from '#lib/lesson/path.ts';
  import { lessonHref, unitHref } from '#lib/routes.ts';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import ProgressRing from './ProgressRing.svelte';

  let { courseId, path }: { courseId: string; path: PathUnit[] } = $props();

  /** Horizontal offsets of the nodes (× 3rem), so the path winds left and right. Every other unit is mirrored. */
  const WAVE = [0, 1, 1.6, 1, 0, -1, -1.6, -1];
  const UNIT_COLORS = 5;

  let open = $state<string>();
  let container = $state<HTMLElement>();

  // Show where the learner continues, if that's further down the page.
  $effect(() => {
    const current = container?.querySelector('[data-current]');
    if (current && current.getBoundingClientRect().top > innerHeight * 0.8) {
      // Only as far as needed, so the review card and buttons above stay in view when possible.
      current.scrollIntoView({ block: 'nearest' });
    }
  });

  async function toggle(node: PathNode) {
    const key = progressKey(node.unitId, node.nodeId);
    open = open === key ? undefined : key;
    if (!open) return;
    // Make sure the card that just opened is visible.
    await tick();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(`card-${key}`)?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }

  function nodeIcon(node: PathNode) {
    if (node.kind === 'checkpoint') return 'trophy';
    if (node.state === 'done') return 'check';
    if (node.state === 'locked') return 'lock';
    return 'star';
  }
</script>

<div class="path" bind:this={container}>
  {#each path as unit (unit.unit.id)}
    {@const color = `var(--unit-${(unit.index % UNIT_COLORS) + 1})`}
    {@const lessons = unit.nodes.filter((node) => node.kind === 'lesson').length}
    <section class="unit" style:--unit={color} aria-labelledby="unit-{unit.index}">
      <header class="banner">
        <div class="banner-text">
          <p class="unit-number">{t('path.unit', { number: unit.index + 1 })}</p>
          <h2 id="unit-{unit.index}">{unit.unit.title}</h2>
          {#if unit.unit.description}<p class="description">{unit.unit.description}</p>{/if}
        </div>
        <div class="banner-side">
          <ProgressRing
            value={unit.done / unit.nodes.length}
            size={52}
            label={t('path.unit_progress', { done: unit.done, total: unit.nodes.length })}
          >
            {unit.done}/{unit.nodes.length}
          </ProgressRing>
          {#if unit.unit.grammar.length > 0 || unit.unit.vocabulary.length > 0}
            <a class="tips" href={unitHref(courseId, unit.unit.id)}>
              <Icon name="book" size={18} />
              {t('path.tips')}
            </a>
          {/if}
        </div>
      </header>

      <ol class="nodes">
        {#each unit.nodes as node, index (node.nodeId)}
          {@const key = progressKey(node.unitId, node.nodeId)}
          {@const isOpen = open === key}
          <li
            class={['row', node.kind]}
            style:--offset={(WAVE[index % WAVE.length] ?? 0) * (unit.index % 2 === 0 ? 1 : -1)}
            data-current={node.state === 'current' ? '' : undefined}
          >
            {#if node.state === 'current'}
              <span class="start-bubble" aria-hidden="true">{t('path.start')}</span>
            {/if}
            <span class="node-wrap">
              <button
                type="button"
                class={['node', node.state, node.kind]}
                aria-expanded={isOpen}
                aria-controls="card-{key}"
                aria-label="{node.kind === 'checkpoint' ? t('path.checkpoint') : node.title}, {t(
                  `path.state.${node.state}` as MessageKey
                )}"
                onclick={() => toggle(node)}
              >
                <Icon name={nodeIcon(node)} size={node.kind === 'checkpoint' ? 38 : 32} />
              </button>
            </span>

            {#if isOpen}
              <div class="card" id="card-{key}">
                {#if node.kind === 'checkpoint'}
                  <h3>{t('path.checkpoint')}</h3>
                  <p>{t('path.checkpoint_text')}</p>
                {:else}
                  <h3>{node.title}</h3>
                  <p>{t('path.lesson_number', { number: index + 1, total: lessons })}</p>
                {/if}

                {#if node.completions > 0}
                  <p class="muted">
                    {t('path.completions', { count: node.completions })} ·
                    {t('path.best', { percent: Math.round(node.bestAccuracy * 100) })}
                  </p>
                {/if}
                {#if node.state === 'locked'}<p class="muted">{t('path.locked')}</p>{/if}

                <Button
                  variant={node.state === 'locked' ? 'secondary' : 'primary'}
                  wide
                  href={lessonHref(courseId, node.unitId, node.nodeId)}
                >
                  {node.state === 'done'
                    ? t('path.practice')
                    : node.state === 'locked'
                      ? t('path.start_anyway')
                      : t('path.start')}
                </Button>
              </div>
            {/if}
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  [data-current] {
    /* Room for the card that opens below the node */
    scroll-margin-block: 2rem 9rem;
  }

  .path {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    --dir: 1;
  }

  :global([dir='rtl']) .path {
    --dir: -1;
  }

  .unit {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    border-radius: var(--radius-l);
    background: var(--unit);
    box-shadow: 0 var(--press-depth) 0 color-mix(in srgb, var(--unit) 70%, #000000);
    color: #ffffff;
  }

  .banner-text {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .unit-number {
    font-size: 0.8125rem;
    font-weight: 900;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: 0.9;
  }

  h2 {
    font-size: 1.375rem;
    overflow-wrap: anywhere;
  }

  .description {
    font-weight: 600;
    opacity: 0.95;
  }

  .banner-side {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-2);
  }

  .tips {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-3);
    border: 2px solid rgb(255 255 255 / 0.6);
    border-radius: var(--radius-full);
    color: #ffffff;
    font-size: 0.875rem;
    font-weight: 800;
    text-decoration: none;
  }

  .tips:hover {
    background: rgb(255 255 255 / 0.15);
  }

  .nodes {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    margin: 0;
    padding: var(--space-2) 0;
    list-style: none;
  }

  .row {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
  }

  .node-wrap,
  .start-bubble {
    transform: translateX(calc(var(--offset) * 3rem * var(--dir)));
  }

  .node {
    display: grid;
    place-items: center;
    width: 4.5rem;
    height: 4.25rem;
    border: 0;
    border-radius: 50%;
    background: var(--unit);
    box-shadow: 0 6px 0 color-mix(in srgb, var(--unit) 70%, #000000);
    color: #ffffff;
    cursor: pointer;
    transition: transform 80ms ease-out;
  }

  .node:active {
    transform: translateY(6px);
    box-shadow: none;
  }

  .node.checkpoint {
    width: 5.25rem;
    height: 5rem;
  }

  .node.done.checkpoint {
    background: var(--color-gold);
    box-shadow: 0 6px 0 var(--color-gold-edge);
    color: #5a3b00;
  }

  .node.locked {
    background: var(--color-disabled);
    box-shadow: 0 6px 0 var(--color-disabled-edge);
    color: var(--color-text-muted);
  }

  /* The node to continue with gets a ring around it. */
  .node.current {
    outline: 5px solid color-mix(in srgb, var(--unit) 35%, transparent);
    outline-offset: 5px;
  }

  .start-bubble {
    position: relative;
    padding: var(--space-1) var(--space-3);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-m);
    background: var(--color-surface);
    color: var(--unit);
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    animation: bob 1.6s ease-in-out infinite;
  }

  :global([data-theme='dark']) .start-bubble {
    color: #ffffff;
  }

  @keyframes bob {
    50% {
      translate: 0 -4px;
    }
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: min(20rem, 100%);
    padding: var(--space-4);
    border: 2px solid var(--color-border);
    border-top: 6px solid var(--unit);
    border-radius: var(--radius-l);
    background: var(--color-surface);
    box-shadow: 0 var(--press-depth) 0 var(--color-border);
    text-align: center;
  }

  .card h3 {
    font-size: 1.125rem;
  }

  .muted {
    color: var(--color-text-muted);
    font-size: 0.9375rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .node {
      transition: none;
    }

    .start-bubble {
      animation: none;
    }
  }
</style>
