<!--
  The big, "pressable" 3D button. A solid bottom edge (box-shadow) makes it look
  raised; on press the button moves down onto that edge.
  Renders an <a> when `href` is given, otherwise a <button>.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  type Variant = 'primary' | 'secondary' | 'success' | 'danger';

  interface Props {
    variant?: Variant;
    /** Stretch to the full width of the parent. */
    wide?: boolean;
    href?: string;
    disabled?: boolean;
    type?: 'button' | 'submit';
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  }

  let {
    variant = 'primary',
    wide = false,
    href,
    disabled = false,
    type = 'button',
    onclick,
    children
  }: Props = $props();
</script>

{#if href && !disabled}
  <a class={['btn', variant, { wide }]} {href}>{@render children()}</a>
{:else}
  <button class={['btn', variant, { wide }]} {type} {disabled} {onclick}>
    {@render children()}
  </button>
{/if}

<style>
  .btn {
    --btn-bg: var(--color-primary);
    --btn-edge: var(--color-primary-edge);
    --btn-text: var(--color-on-primary);

    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 3rem;
    padding: var(--space-3) var(--space-5);
    border: 2px solid transparent;
    border-radius: var(--radius-m);
    background: var(--btn-bg);
    color: var(--btn-text);
    font: inherit;
    font-size: 1.0625rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    text-decoration: none;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    box-shadow: 0 var(--press-depth) 0 var(--btn-edge);
    transition:
      transform 70ms ease,
      box-shadow 70ms ease,
      filter 120ms ease;
  }

  .btn:hover {
    filter: brightness(1.07);
  }

  .btn:active {
    transform: translateY(var(--press-depth));
    box-shadow: 0 0 0 var(--btn-edge);
  }

  .btn:focus-visible {
    outline: 3px solid var(--color-focus);
    outline-offset: 3px;
  }

  .wide {
    width: 100%;
  }

  .secondary {
    --btn-bg: var(--color-surface);
    --btn-edge: var(--color-border-strong);
    --btn-text: var(--color-primary-text);
    border-color: var(--color-border-strong);
  }

  .success {
    --btn-bg: var(--color-success);
    --btn-edge: var(--color-success-edge);
  }

  .danger {
    --btn-bg: var(--color-danger);
    --btn-edge: var(--color-danger-edge);
  }

  /* Must come after :active so a disabled button doesn't move. */
  .btn:disabled {
    --btn-bg: var(--color-disabled);
    --btn-edge: var(--color-disabled-edge);
    --btn-text: var(--color-text-muted);
    border-color: transparent;
    cursor: not-allowed;
    filter: none;
    transform: none;
    box-shadow: 0 var(--press-depth) 0 var(--btn-edge);
  }
</style>
