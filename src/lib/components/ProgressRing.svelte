<!-- A circular progress indicator (0–1), optionally with content in the middle. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    value: number;
    size?: number;
    stroke?: number;
    /** Accessible description, e.g. "2 of 4 done". */
    label: string;
    children?: Snippet;
  }

  let { value, size = 48, stroke = 6, label, children }: Props = $props();

  const radius = $derived((size - stroke) / 2);
  const circumference = $derived(2 * Math.PI * radius);
  const offset = $derived(circumference * (1 - Math.min(1, Math.max(0, value))));
</script>

<span class="ring" style:--size="{size}px" role="img" aria-label={label}>
  <svg width={size} height={size} viewBox="0 0 {size} {size}" aria-hidden="true">
    <circle class="track" cx={size / 2} cy={size / 2} r={radius} stroke-width={stroke} />
    <circle
      class="value"
      cx={size / 2}
      cy={size / 2}
      r={radius}
      stroke-width={stroke}
      stroke-dasharray={circumference}
      stroke-dashoffset={offset}
    />
  </svg>
  {#if children}<span class="center">{@render children()}</span>{/if}
</span>

<style>
  .ring {
    position: relative;
    display: inline-grid;
    flex-shrink: 0;
    place-items: center;
    width: var(--size);
    height: var(--size);
  }

  svg {
    position: absolute;
    inset: 0;
    transform: rotate(-90deg);
  }

  circle {
    fill: none;
    stroke-linecap: round;
  }

  .track {
    stroke: var(--ring-track, rgb(255 255 255 / 0.3));
  }

  .value {
    stroke: var(--ring-color, #ffffff);
    transition: stroke-dashoffset 400ms ease-out;
  }

  .center {
    position: relative;
    font-size: 0.75rem;
    font-weight: 900;
  }

  @media (prefers-reduced-motion: reduce) {
    .value {
      transition: none;
    }
  }
</style>
