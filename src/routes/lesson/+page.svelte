<!--
  Playing a lesson, a checkpoint or a review:
    /lesson?course=<id>&unit=<unit id>&lesson=<lesson id>
    /lesson?course=<id>&unit=<unit id>&checkpoint=1
    /lesson?course=<id>&review=1

  Keyboard: Enter = check / continue, 1–4 = pick an option.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
  import Confetti from '#lib/components/Confetti.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LessonFeedback from '#lib/components/LessonFeedback.svelte';
  import LessonResult, { type GameOutcome } from '#lib/components/LessonResult.svelte';
  import Modal from '#lib/components/Modal.svelte';
  import RichText from '#lib/components/RichText.svelte';
  import ChoiceExercise from '#lib/components/exercises/ChoiceExercise.svelte';
  import FillBlankExercise from '#lib/components/exercises/FillBlankExercise.svelte';
  import ListenExercise from '#lib/components/exercises/ListenExercise.svelte';
  import MatchPairsExercise from '#lib/components/exercises/MatchPairsExercise.svelte';
  import TranslateExercise from '#lib/components/exercises/TranslateExercise.svelte';
  import WordBankExercise from '#lib/components/exercises/WordBankExercise.svelte';
  import type { CheckResult, ExerciseContext, ExerciseHandle } from '#lib/components/exercises/types.ts';
  import type { Course, Exercise, GrammarItem } from '#lib/course/types.ts';
  import { getCourse, listCourses } from '#lib/db/courses.ts';
  import { getItemStates } from '#lib/db/learning.ts';
  import { recordSession } from '#lib/db/progress.ts';
  import { playSound } from '#lib/game/sound.ts';
  import { loadGameState, unlockAchievements } from '#lib/game/state.ts';
  import { sessionXp, XP_RULES } from '#lib/game/xp.ts';
  import { t } from '#lib/i18n/index.ts';
  import { specialCharacters } from '#lib/lesson/characters.ts';
  import { CHECKPOINT, REVIEW } from '#lib/lesson/path.ts';
  import { LessonSession, checkpointExercises, type SessionStats } from '#lib/lesson/session.svelte.ts';
  import { stopSpeaking } from '#lib/lesson/speech.ts';
  import { getDailyGoal } from '#lib/stores/preferences.svelte.ts';
  import { dueStates, reviewExercises } from '#lib/srs/review.ts';
  import { updateScore } from '#lib/stats/overview.ts';
  import { courseHref } from '#lib/routes.ts';

  interface Lesson {
    course: Course;
    /** Undefined for reviews (their title comes from the language pack). */
    title?: string;
    unitId: string;
    nodeId: string;
    /** New exercises for every round (checkpoints pick a new mix, reviews what is due now). */
    exercises: () => Promise<Exercise[]>;
    context: ExerciseContext;
    grammar: Map<string, GrammarItem>;
  }

  const query = page.url.searchParams;
  const courseId = query.get('course') ?? '';
  const isCheckpoint = query.has('checkpoint');
  const isReview = query.has('review');
  const kind = isReview ? 'review' : isCheckpoint ? 'checkpoint' : 'lesson';

  let lesson = $state.raw<Lesson | null>();
  let session = $state.raw<LessonSession>();
  /** A review with nothing due. */
  let empty = $state(false);
  /** Items still due after a review round. */
  let moreDue = $state(0);
  let startedAt = $state(0);
  let finishedAt = $state(0);

  let ready = $state(false);
  let result = $state.raw<CheckResult>();
  let handle = $state<ExerciseHandle>();
  let praise = $state(1);
  let saveFailed = $state(false);
  let outcome = $state.raw<GameOutcome>();
  let quitOpen = $state(false);
  let tip = $state.raw<GrammarItem>();

  const item = $derived(session?.current);
  const percent = $derived(Math.round((session?.progress ?? 0) * 100));
  const tipFor = $derived.by(() => {
    const ids = item?.exercise.teaches ?? [];
    return ids.map((id) => lesson?.grammar.get(id)).find((entry) => entry !== undefined);
  });

  onMount(() => {
    load();
    return stopSpeaking;
  });

  async function load() {
    const course = (await getCourse(courseId))?.course;
    if (!course) {
      lesson = null;
      return;
    }
    const shared = {
      course,
      context: {
        courseId,
        targetLanguage: course.target_language,
        sourceLanguage: course.source_language,
        specialCharacters: specialCharacters(course)
      },
      grammar: new Map(course.units.flatMap((u) => u.grammar.map((entry) => [entry.id, entry] as const)))
    };

    if (isReview) {
      lesson = { ...shared, unitId: '', nodeId: REVIEW, exercises: () => dueExercises(course) };
    } else {
      const unit = course.units.find((candidate) => candidate.id === query.get('unit'));
      const single = isCheckpoint ? undefined : unit?.lessons.find((candidate) => candidate.id === query.get('lesson'));
      if (!unit || (!isCheckpoint && !single)) {
        lesson = null;
        return;
      }
      lesson = {
        ...shared,
        title: single ? single.title : unit.title,
        unitId: unit.id,
        nodeId: single ? single.id : CHECKPOINT,
        exercises: async () => (single ? single.exercises : checkpointExercises(unit.lessons))
      };
    }
    start();
  }

  async function dueExercises(course: Course): Promise<Exercise[]> {
    const due = dueStates(await getItemStates([course.id]), course, Date.now());
    return reviewExercises(
      course,
      due.map((state) => state.itemId)
    );
  }

  async function start() {
    if (!lesson) return;
    const exercises = await lesson.exercises();
    empty = exercises.length === 0;
    session = empty ? undefined : new LessonSession(exercises);
    startedAt = Date.now();
    finishedAt = 0;
    ready = false;
    result = undefined;
    saveFailed = false;
    moreDue = 0;
    outcome = undefined;
  }

  function check() {
    if (!session || !handle || !ready || result) return;
    result = handle.check();
    session.answer(result);
    praise = 1 + Math.floor(Math.random() * 4);
    const right = result.verdict !== 'wrong';
    playSound(!right ? 'wrong' : session.combo > 0 && session.combo % XP_RULES.comboLength === 0 ? 'combo' : 'correct');
  }

  function advance() {
    if (!session) return;
    stopSpeaking();
    ready = false;
    result = undefined;
    if (session.finished) finish();
  }

  function next() {
    session?.next();
    advance();
  }

  function skip() {
    session?.skip();
    advance();
  }

  function onready(value: boolean) {
    ready = value;
    // Match pairs are checked as soon as all pairs are found.
    if (value && item?.exercise.type === 'match_pairs') check();
  }

  async function finish() {
    if (!session || !lesson) return;
    finishedAt = Date.now();
    const goal = getDailyGoal();
    const xp = sessionXp(kind, session.stats);
    let before;
    try {
      before = await loadGameState();
      await recordSession({
        courseId,
        unitId: lesson.unitId,
        nodeId: lesson.nodeId,
        startedAt,
        finishedAt,
        stats: session.stats,
        grades: session.grades,
        xp: xp.total
      });
    } catch (error) {
      console.error(error);
      saveFailed = true;
      playSound('complete');
      return;
    }
    try {
      const after = await loadGameState();
      const achievements = await unlockAchievements(goal, { seen: true });
      outcome = {
        xp,
        xpToday: after.xpToday,
        goal,
        goalReached: before.xpToday < goal && after.xpToday >= goal,
        // The first session of the day lights (or keeps) the flame.
        streak: before.streak.activeToday ? undefined : after.streak.current,
        achievements
      };
      playSound(outcome.goalReached || achievements.length > 0 ? 'celebrate' : 'complete');
    } catch (error) {
      // The session is saved; only the game summary is missing.
      console.error(error);
      playSound('complete');
    }
    try {
      await updateScore(lesson.course.target_language, await listCourses());
      if (isReview) moreDue = dueStates(await getItemStates([courseId]), lesson.course, Date.now()).length;
    } catch (error) {
      // The session is saved; only the score of today or the due count is missing.
      console.error(error);
    }
  }

  function leave() {
    stopSpeaking();
    goto(courseHref(courseId));
  }

  function close() {
    if (session && (session.progress > 0 || result)) quitOpen = true;
    else leave();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || quitOpen || tip || !session || session.finished) return;
    // The bottom bar, the top bar and dialogs handle Enter themselves. Inside the
    // exercise, Enter always checks: also after clicking an option with the mouse.
    const target = event.target as HTMLElement;
    if (target.closest('footer, header, dialog, a')) return;
    event.preventDefault();
    if (result) next();
    else check();
  }

  const finishedStats = $derived<SessionStats | undefined>(finishedAt ? session?.stats : undefined);
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>{lesson ? `${lesson.title ?? t('review.title')} · ` : ''}{t('app.name')}</title>
</svelte:head>

{#if lesson === null}
  <main class="missing">
    <Card>
      <h1>{t('lesson.not_found')}</h1>
      <Button href={courseHref(courseId)}>{t('unit.back')}</Button>
    </Card>
  </main>
{:else if lesson && empty}
  <main class="missing">
    <Card>
      <h1>{t('review.empty.title')}</h1>
      <p>{t('review.empty.text')}</p>
      <Button href={courseHref(courseId)}>{t('unit.back')}</Button>
    </Card>
  </main>
{:else if lesson && session}
  <div class="lesson">
    {#if finishedStats}
      <LessonResult
        stats={finishedStats}
        durationMs={finishedAt - startedAt}
        {kind}
        practised={session.grades.size}
        {saveFailed}
        {outcome}
        oncontinue={leave}
        onagain={!isReview ? start : moreDue > 0 ? start : undefined}
        againLabel={isReview ? t('result.more', { count: moreDue }) : undefined}
      />
    {:else if item}
      <header class="top">
        <button type="button" class="close" onclick={close} aria-label={t('lesson.close')}>
          <Icon name="close" size={26} />
        </button>
        <div
          class="bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={t('lesson.progress', { percent })}
        >
          <span class="fill" style:width="{percent}%"></span>
        </div>
      </header>

      <main class="stage">
        {#key item}
          <div class="exercise" data-exercise-index={item.index}>
            {#if item.attempt > 0}
              <p class="retry"><Icon name="refresh" size={18} />{t('lesson.retry')}</p>
            {/if}
            {#if item.exercise.type === 'choice'}
              <ChoiceExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {:else if item.exercise.type === 'translate'}
              <TranslateExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {:else if item.exercise.type === 'word_bank'}
              <WordBankExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {:else if item.exercise.type === 'match_pairs'}
              <MatchPairsExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {:else if item.exercise.type === 'fill_blank'}
              <FillBlankExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {:else if item.exercise.type === 'listen'}
              <ListenExercise bind:this={handle} exercise={item.exercise} context={lesson.context} disabled={!!result} {onready} />
            {/if}
          </div>
        {/key}
      </main>

      <LessonFeedback
        {result}
        {ready}
        {praise}
        combo={session.combo}
        canSkip={item.exercise.type === 'listen'}
        tipTitle={tipFor?.title}
        isMatchPairs={item.exercise.type === 'match_pairs'}
        oncheck={check}
        oncontinue={next}
        onskip={skip}
        ontip={() => (tip = tipFor)}
      />
    {/if}
  </div>
{/if}

{#if outcome?.goalReached || outcome?.achievements.length}<Confetti />{/if}

<Modal open={quitOpen} title={t('lesson.quit.title')} onclose={() => (quitOpen = false)}>
  <p>{t('lesson.quit.text')}</p>
  {#snippet actions()}
    <Button wide onclick={() => (quitOpen = false)}>{t('lesson.quit.stay')}</Button>
    <Button variant="secondary" wide onclick={leave}>{t('lesson.quit.leave')}</Button>
  {/snippet}
</Modal>

<Modal open={tip !== undefined} title={tip?.title ?? ''} onclose={() => (tip = undefined)}>
  {#if tip}<RichText text={tip.explanation} />{/if}
</Modal>

<style>
  .lesson {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }

  .missing {
    max-width: var(--content-width);
    margin: var(--space-7) auto;
    padding: 0 var(--space-4);
  }

  .top {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    max-width: var(--content-width);
    margin-inline: auto;
    padding: var(--space-4);
    padding-top: calc(var(--space-4) + env(safe-area-inset-top));
  }

  .close {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 0;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .close:hover {
    background: var(--color-surface-sunken);
  }

  .bar {
    flex: 1;
    height: 1.125rem;
    overflow: hidden;
    border-radius: var(--radius-full);
    background: var(--color-surface-sunken);
  }

  .fill {
    display: block;
    height: 100%;
    min-width: 1.125rem;
    border-radius: inherit;
    background: var(--color-success);
    /* A light stripe, like a highlight on a pressed button */
    box-shadow: inset 0 4px 0 -1px rgb(255 255 255 / 0.3);
    transition: width 300ms ease-out;
  }

  .stage {
    flex: 1;
    width: 100%;
    max-width: var(--content-width);
    margin-inline: auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }

  .exercise {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    animation: enter 200ms ease-out;
  }

  .retry {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: var(--space-2);
    margin-bottom: calc(var(--space-3) * -1);
    color: var(--color-warning-text);
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-size: 0.875rem;
  }

  @keyframes enter {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fill {
      transition: none;
    }

    .exercise {
      animation: none;
    }
  }
</style>
