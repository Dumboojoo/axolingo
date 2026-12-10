<!--
  Listen and type. Plays the course's recording, or reads the first answer
  aloud with the device's speech synthesis.
-->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { languageName, t } from '#lib/i18n/index.ts';
  import { checkTypedAnswer } from '#lib/lesson/answer-check.ts';
  import { hasVoiceFor } from '#lib/lesson/speech.ts';
  import SpeakButton from '../SpeakButton.svelte';
  import Prompt from './Prompt.svelte';
  import TextAnswer from './TextAnswer.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'listen' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, context, disabled, onready }: Props = $props();
  let value = $state('');
  let player = $state<SpeakButton>();

  const text = $derived(exercise.answers[0] ?? '');
  // Without a recording we depend on a voice for the language.
  const noVoice = $derived(!exercise.audio && hasVoiceFor(context.targetLanguage) === false);

  $effect(() => onready(value.trim() !== ''));

  $effect(() => {
    // Play once when the exercise appears (browsers may block this until the first tap).
    player?.play();
  });

  export function check(): CheckResult {
    const result = checkTypedAnswer(value, exercise.answers, context.targetLanguage);
    return result.verdict === 'correct' ? { verdict: 'correct' } : result;
  }
</script>

<Prompt instruction={t('exercise.listen')} />

<div class="players">
  <SpeakButton
    bind:this={player}
    {text}
    language={context.targetLanguage}
    courseId={context.courseId}
    audio={exercise.audio}
    label={t('exercise.listen.play')}
    size="large"
  />
  <SpeakButton
    {text}
    language={context.targetLanguage}
    courseId={context.courseId}
    audio={exercise.audio}
    label={t('exercise.listen.slow')}
    size="large"
    slow
  />
</div>

{#if noVoice}
  <p class="no-voice" role="status">
    {t('exercise.listen.no_voice', { language: languageName(context.targetLanguage) })}
  </p>
{/if}

<TextAnswer
  bind:value
  placeholder={t('exercise.listen.placeholder')}
  label={t('exercise.listen.placeholder')}
  characters={context.specialCharacters}
  lang={context.targetLanguage}
  {disabled}
/>

<style>
  .players {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: var(--space-5);
    padding: var(--space-3) 0;
  }

  .no-voice {
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-m);
    background: var(--color-surface-sunken);
    color: var(--color-text-muted);
    font-weight: 600;
  }
</style>
