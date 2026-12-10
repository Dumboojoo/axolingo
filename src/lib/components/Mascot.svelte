<!--
  Axo, the axolotl mascot. Each pose is an image in assets/mascot/<pose>.webp
  (transparent background). To add a pose, add the file and its name below.

  A `mood` picks a pose and a small animation. Moods whose pose doesn't exist
  yet use the waving pose, so new artwork only needs to be added to POSES:
  happy → `cheer`, comfort → `comfort`, celebrate → `celebrate`.
-->
<script lang="ts" module>
  import wave from '#assets/mascot/wave.webp';

  const POSES: Record<string, { url: string; width: number; height: number }> = {
    wave: { url: wave, width: 800, height: 484 }
  };

  export type MascotPose = 'wave' | 'cheer' | 'comfort' | 'celebrate';
  export type MascotMood = 'idle' | 'happy' | 'comfort' | 'celebrate';

  const MOOD_POSES: Record<MascotMood, MascotPose> = {
    idle: 'wave',
    happy: 'cheer',
    comfort: 'comfort',
    celebrate: 'celebrate'
  };
</script>

<script lang="ts">
  interface Props {
    /** A fixed pose. Without one, the mood decides. */
    pose?: MascotPose;
    mood?: MascotMood;
    /** Displayed width in CSS pixels; the height follows. */
    width?: number;
  }

  let { pose, mood = 'idle', width = 240 }: Props = $props();
  const image = $derived(POSES[pose ?? MOOD_POSES[mood]] ?? POSES.wave!);
</script>

<!-- Decorative: the text next to it says what matters. -->
<img
  class={['mascot', mood]}
  src={image.url}
  alt=""
  width={image.width}
  height={image.height}
  style:--width="{width}px"
/>

<style>
  .mascot {
    display: block;
    width: min(var(--width), 100%);
    height: auto;
    margin-inline: auto;
    transform-origin: 50% 90%;
  }

  @media (prefers-reduced-motion: no-preference) {
    .happy {
      animation: hop 600ms ease-out 2;
    }

    .comfort {
      animation: sway 1400ms ease-in-out;
    }

    .celebrate {
      animation: jump 900ms cubic-bezier(0.3, 0, 0.3, 1) 2;
    }
  }

  @keyframes hop {
    0%,
    100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(-14%);
    }
    70% {
      transform: translateY(0) scale(1.03, 0.97);
    }
  }

  @keyframes sway {
    0%,
    100% {
      transform: rotate(0);
    }
    25% {
      transform: rotate(-5deg);
    }
    75% {
      transform: rotate(4deg);
    }
  }

  @keyframes jump {
    0%,
    100% {
      transform: translateY(0) scale(1);
    }
    15% {
      transform: translateY(0) scale(1.06, 0.92);
    }
    50% {
      transform: translateY(-22%) rotate(-4deg) scale(0.98, 1.04);
    }
    85% {
      transform: translateY(0) scale(1.04, 0.96);
    }
  }
</style>
