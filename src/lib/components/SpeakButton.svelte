<!--
  Plays a word or sentence: the course's recording if it has one, otherwise
  the device's speech synthesis.
-->
<script lang="ts">
  import { getCourseFile } from '#lib/db/courses.ts';
  import { playRecording, speak } from '#lib/lesson/speech.ts';
  import Icon from './Icon.svelte';

  interface Props {
    text: string;
    language: string;
    courseId: string;
    /** Path of a recording in the course, e.g. `audio/hola.mp3`. */
    audio?: string;
    label: string;
    slow?: boolean;
    size?: 'small' | 'large';
  }

  let { text, language, courseId, audio, label, slow = false, size = 'small' }: Props = $props();

  /** Plays the text. Exported so lessons can play it automatically. */
  export async function play(): Promise<void> {
    const file = audio ? await getCourseFile(courseId, audio) : undefined;
    if (file) await playRecording(file, { slow });
    else await speak(text, language, { slow });
  }
</script>

<button type="button" class={['speak', size, { slow }]} onclick={play} aria-label={label} title={label}>
  <Icon name={slow ? 'snail' : 'speaker'} size={size === 'large' ? (slow ? 30 : 40) : 22} />
</button>

<style>
  .speak {
    display: inline-grid;
    flex-shrink: 0;
    place-items: center;
    border: 0;
    border-radius: var(--radius-m);
    background: var(--color-primary);
    box-shadow: 0 var(--press-depth) 0 var(--color-primary-edge);
    color: var(--color-on-primary);
    cursor: pointer;
    transition: transform 80ms ease-out;
  }

  .small {
    width: 2.5rem;
    height: 2.5rem;
  }

  .large {
    width: 6rem;
    height: 6rem;
    border-radius: var(--radius-l);
  }

  .large.slow {
    width: 4rem;
    height: 4rem;
  }

  .slow {
    background: var(--color-surface);
    box-shadow: 0 var(--press-depth) 0 var(--color-border-strong);
    border: 2px solid var(--color-border-strong);
    color: var(--color-primary-text);
  }

  .speak:active {
    transform: translateY(var(--press-depth));
    box-shadow: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .speak {
      transition: none;
    }
  }
</style>
