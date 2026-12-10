<!--
  Axo, the axolotl mascot. Each pose is an image in assets/mascot/<pose>.webp
  (transparent background). To add a pose, add the file and its name below.
-->
<script lang="ts" module>
  import wave from '#assets/mascot/wave.webp';

  const POSES = {
    wave: { url: wave, width: 800, height: 484 }
  } as const;

  export type MascotPose = keyof typeof POSES;
</script>

<script lang="ts">
  interface Props {
    pose: MascotPose;
    /** Displayed width in CSS pixels; the height follows. */
    width?: number;
  }

  let { pose, width = 240 }: Props = $props();
  const image = $derived(POSES[pose]);
</script>

<!-- Decorative: the text next to it says what matters. -->
<img
  class="mascot"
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
  }
</style>
