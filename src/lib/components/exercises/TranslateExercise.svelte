<!-- Translate a sentence by typing it. Checked tolerantly (case, punctuation, accents, typos). -->
<script lang="ts">
  import type { Exercise } from '#lib/course/types.ts';
  import { t } from '#lib/i18n/index.ts';
  import { checkTypedAnswer } from '#lib/lesson/answer-check.ts';
  import Prompt from './Prompt.svelte';
  import TextAnswer from './TextAnswer.svelte';
  import type { CheckResult, ExerciseContext } from './types.ts';

  interface Props {
    exercise: Extract<Exercise, { type: 'translate' }>;
    context: ExerciseContext;
    disabled: boolean;
    onready: (ready: boolean) => void;
  }

  let { exercise, context, disabled, onready }: Props = $props();
  let value = $state('');

  $effect(() => onready(value.trim() !== ''));

  export function check(): CheckResult {
    const result = checkTypedAnswer(value, exercise.answers);
    return result.verdict === 'correct' ? { verdict: 'correct' } : result;
  }
</script>

<Prompt instruction={t('exercise.translate')} text={exercise.prompt} />

<TextAnswer
  bind:value
  placeholder={t('exercise.translate.placeholder')}
  label={t('exercise.translate.placeholder')}
  characters={context.specialCharacters}
  {disabled}
/>
