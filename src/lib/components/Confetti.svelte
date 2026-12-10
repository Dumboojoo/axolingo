<!--
  Pixel confetti for milestones: small squares in the app's colours, like the
  loose pixels on the axolotl in the logo. Purely decorative, and not shown
  at all when the system asks for reduced motion.
-->
<script lang="ts">
  const COLORS = ['var(--color-brand)', 'var(--color-pink)', 'var(--color-gold)', 'var(--color-success)', 'var(--color-navy)'];

  const pieces = Array.from({ length: 36 }, (_, index) => ({
    left: Math.random() * 100,
    delay: Math.random() * 600,
    duration: 1600 + Math.random() * 1200,
    drift: (Math.random() - 0.5) * 120,
    size: 6 + Math.round(Math.random() * 3) * 2,
    color: COLORS[index % COLORS.length]
  }));
</script>

<div class="confetti" aria-hidden="true">
  {#each pieces as piece, index (index)}
    <span
      style:left="{piece.left}%"
      style:width="{piece.size}px"
      style:height="{piece.size}px"
      style:background={piece.color}
      style:animation-delay="{piece.delay}ms"
      style:animation-duration="{piece.duration}ms"
      style:--drift="{piece.drift}px"
    ></span>
  {/each}
</div>

<style>
  .confetti {
    position: fixed;
    inset: 0;
    z-index: 20;
    overflow: hidden;
    pointer-events: none;
  }

  span {
    position: absolute;
    top: -16px;
    opacity: 0;
    animation-name: fall;
    animation-timing-function: cubic-bezier(0.25, 0.4, 0.6, 1);
    animation-fill-mode: forwards;
  }

  @keyframes fall {
    0% {
      opacity: 1;
      transform: translate(0, 0) rotate(0);
    }
    85% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(var(--drift), 105vh) rotate(540deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .confetti {
      display: none;
    }
  }
</style>
