<!--
  The language score over time: one line with a soft area below it, drawn in
  real pixels (so lines stay 2px and text never scales).

  - Hover (or the arrow keys when the chart has focus) shows a day's value.
    For keyboard and screen readers the chart works like a slider over the days.
  - The same values are always available in the table below the chart.
  - Needs at least two days of history.
-->
<script lang="ts">
  import type { ScoreSnapshot } from '#lib/db/database.ts';
  import { formatDate, formatNumber, t } from '#lib/i18n/index.ts';
  import { dayToDate, daysBetween } from '#lib/stats/days.ts';

  let { history }: { history: ScoreSnapshot[] } = $props();

  // Layout in px: plot height, x-axis band, and room for tick and end labels.
  const HEIGHT = 170;
  const TOP = 24;
  const AXIS = 28;
  const LEFT = 40;
  const RIGHT = 20;

  let width = $state(0);
  let active = $state<number>();

  /** A round step for 2–4 y-axis intervals (1, 2, 5, 10, 20, 50 …). */
  function niceStep(max: number): number {
    if (max <= 4) return 1;
    const raw = max / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 5, 10].map((m) => m * power).find((step) => step >= raw)!;
  }

  const first = $derived(history[0]!.day);
  const last = $derived(history.at(-1)!);
  const span = $derived(Math.max(1, daysBetween(first, last.day)));
  const max = $derived(Math.max(...history.map((point) => point.score)));
  const step = $derived(niceStep(max));
  const top = $derived(Math.max(step, Math.ceil(max / step) * step));
  const ticks = $derived(Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step));

  const plotWidth = $derived(Math.max(0, width - LEFT - RIGHT));
  const y = (score: number) => TOP + HEIGHT - (score / top) * HEIGHT;
  const points = $derived(
    history.map((point) => ({
      ...point,
      x: LEFT + (daysBetween(first, point.day) / span) * plotWidth,
      y: y(point.score),
      date: formatDate(dayToDate(point.day))
    }))
  );
  const line = $derived(points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(''));
  const area = $derived(`${line}L${points.at(-1)!.x},${y(0)}L${points[0]!.x},${y(0)}Z`);
  const shown = $derived(active === undefined ? undefined : points[active]);
  const end = $derived(points.at(-1)!);

  function nearest(px: number): number {
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(points[i]!.x - px) < Math.abs(points[best]!.x - px)) best = i;
    }
    return best;
  }

  function onpointermove(event: PointerEvent) {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect();
    active = nearest(event.clientX - box.left);
  }

  function onkeydown(event: KeyboardEvent) {
    const lastIndex = points.length - 1;
    const current = active ?? lastIndex;
    const moves: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: lastIndex
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    active = Math.min(lastIndex, Math.max(0, moves[event.key]!));
  }

  const summary = $derived(
    t('stats.history.summary', {
      from: points[0]!.date,
      to: points.at(-1)!.date,
      first: formatNumber(history[0]!.score),
      last: formatNumber(last.score),
      max: formatNumber(max)
    })
  );
</script>

<figure class="chart">
  <div class="plot" bind:clientWidth={width}>
    {#if width > 0}
      <svg
        {width}
        height={TOP + HEIGHT + AXIS}
        tabindex="0"
        role="slider"
        aria-orientation="horizontal"
        aria-label={t('stats.history.keys')}
        aria-describedby="score-summary"
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={active ?? points.length - 1}
        aria-valuetext={t('stats.history.point', {
          date: (shown ?? end).date,
          score: formatNumber((shown ?? end).score)
        })}
        {onpointermove}
        onpointerleave={() => (active = undefined)}
        onfocus={() => (active = points.length - 1)}
        onblur={() => (active = undefined)}
        {onkeydown}
      >
        <!-- y grid and ticks -->
        {#each ticks as tick (tick)}
          <line class="grid" x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} />
          <text class="tick" x={LEFT - 8} y={y(tick)} text-anchor="end" dominant-baseline="middle">
            {formatNumber(tick)}
          </text>
        {/each}

        <!-- x axis: first and last day -->
        <text class="tick" x={points[0]!.x} y={TOP + HEIGHT + 20} text-anchor="start">{points[0]!.date}</text>
        <text class="tick" x={points.at(-1)!.x} y={TOP + HEIGHT + 20} text-anchor="end">{points.at(-1)!.date}</text>

        <path class="area" d={area} />
        <path class="line" d={line} />

        {#if shown}
          <line class="crosshair" x1={shown.x} x2={shown.x} y1={TOP} y2={TOP + HEIGHT} />
        {/if}

        <!-- end dot with its value -->
        <circle class="dot" cx={end.x} cy={end.y} r="4.5" />
        {#if !shown || shown === end}
          <text class="end-label" x={end.x} y={end.y - 12} text-anchor="end">{formatNumber(end.score)}</text>
        {/if}

        {#if shown && shown !== end}
          <circle class="dot" cx={shown.x} cy={shown.y} r="4.5" />
        {/if}
      </svg>

      {#if shown}
        <div
          class="tooltip"
          style:left="{Math.min(Math.max(shown.x, 56), width - 56)}px"
          style:top="{shown.y}px"
          aria-hidden="true"
        >
          <strong>{formatNumber(shown.score)}</strong>
          <span>{shown.date}</span>
        </div>
      {/if}
    {/if}
  </div>

  <p id="score-summary" class="visually-hidden">{summary}</p>

  <details class="table-view">
    <summary>{t('stats.history.table')}</summary>
    <table>
      <thead>
        <tr><th scope="col">{t('stats.history.date')}</th><th scope="col">{t('stats.history.score')}</th></tr>
      </thead>
      <tbody>
        {#each [...points].reverse() as point (point.day)}
          <tr>
            <td>{formatDate(dayToDate(point.day), { day: 'numeric', month: 'short', year: 'numeric' })}</td>
            <td>{formatNumber(point.score)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </details>
</figure>

<style>
  .chart {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
  }

  .plot {
    position: relative;
    width: 100%;
    /* Includes the x-axis band, so nothing gets cut off or scrolls. */
    min-height: calc(170px + 24px + 28px);
  }

  svg {
    display: block;
    overflow: visible;
    border-radius: var(--radius-s);
    touch-action: pan-y;
  }

  svg:focus-visible {
    outline: 3px solid var(--color-focus);
    outline-offset: 4px;
  }

  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
    shape-rendering: crispEdges;
  }

  .tick {
    fill: var(--color-text-muted);
    font-size: 0.75rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .area {
    fill: var(--chart-line);
    opacity: 0.1;
  }

  .line {
    fill: none;
    stroke: var(--chart-line);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .crosshair {
    stroke: var(--color-border-strong);
    stroke-width: 1;
    shape-rendering: crispEdges;
  }

  .dot {
    fill: var(--chart-line);
    /* The 2px ring in the card colour keeps the dot readable on the line. */
    stroke: var(--color-surface);
    stroke-width: 2;
  }

  .end-label {
    fill: var(--color-text);
    font-size: 0.875rem;
    font-weight: 800;
  }

  .tooltip {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--space-1) var(--space-3);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-s);
    background: var(--color-surface);
    box-shadow: 0 3px 0 var(--color-border);
    transform: translate(-50%, calc(-100% - 12px));
    pointer-events: none;
    white-space: nowrap;
  }

  .tooltip strong {
    font-size: 1.0625rem;
  }

  .tooltip span {
    color: var(--color-text-muted);
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .table-view summary {
    width: fit-content;
    color: var(--color-primary-text);
    font-weight: 800;
    cursor: pointer;
  }

  table {
    width: 100%;
    margin-top: var(--space-2);
    border-collapse: collapse;
  }

  th,
  td {
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--color-border);
    text-align: start;
    font-variant-numeric: tabular-nums;
  }

  th {
    color: var(--color-text-muted);
    font-size: 0.875rem;
  }
</style>
