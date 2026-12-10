/**
 * The flow of one lesson: which exercise comes next, and how it went.
 *
 * - Exercises are played in the order the course author wrote them.
 * - A wrongly answered exercise comes back at the end of the lesson, until it
 *   is answered correctly ("Fehler kommen wieder").
 * - Accuracy counts how many exercises were right at the first try.
 * - Every word or grammar topic the exercises practise (`teaches`) gets one
 *   grade for spaced repetition: the worst first try of the session.
 * - A combo counts right answers in a row (also repetitions); a wrong answer
 *   ends it. Every XP_RULES.comboLength in a row is worth bonus XP.
 *
 * The `.svelte.ts` extension lets this class use $state, so components that
 * read it update automatically.
 */
import type { Exercise } from '#lib/course/types.ts';
import { XP_RULES } from '#lib/game/xp.ts';
import { gradeFor, worseGrade, type Grade } from '#lib/srs/grade.ts';
import type { Verdict } from './answer-check.ts';

export interface SessionItem {
  exercise: Exercise;
  /** Position of the exercise in the lesson (stable across retries). */
  index: number;
  /** 0 for the first try, 1+ for repetitions of a mistake. */
  attempt: number;
}

export interface ExerciseResult {
  verdict: Verdict;
  /** Wrong picks inside the exercise (match pairs). */
  mistakes?: number;
}

export interface SessionStats {
  exercises: number;
  /** Exercises answered right at the first try. */
  firstTry: number;
  /** Wrong answers in total, including repetitions and wrong pairs. */
  mistakes: number;
  skipped: number;
  /** firstTry / (exercises − skipped), 0–1. 1 if everything was skipped. */
  accuracy: number;
  /** Longest run of right answers. */
  bestCombo: number;
  /** How often a run reached a full combo (every XP_RULES.comboLength answers). */
  combos: number;
}

export class LessonSession {
  readonly exercises: readonly Exercise[];

  #queue = $state.raw<SessionItem[]>([]);
  #position = $state(0);
  #cleared = $state(0);
  #firstTry = 0;
  #mistakes = 0;
  #skipped = 0;
  #grades = new Map<string, Grade>();
  #combo = $state(0);
  #bestCombo = 0;
  #combos = 0;

  constructor(exercises: readonly Exercise[]) {
    if (exercises.length === 0) throw new Error('A lesson needs at least one exercise.');
    this.exercises = exercises;
    this.#queue = exercises.map((exercise, index) => ({ exercise, index, attempt: 0 }));
  }

  /** The exercise to show now, or undefined when the lesson is finished. */
  get current(): SessionItem | undefined {
    return this.#queue[this.#position];
  }

  get finished(): boolean {
    return this.#position >= this.#queue.length;
  }

  /** Share of exercises done (answered correctly or skipped), 0–1. Mistakes don't advance it. */
  get progress(): number {
    return this.#cleared / this.exercises.length;
  }

  /** Records the result of the current exercise. Call `next()` afterwards. */
  answer(result: ExerciseResult): void {
    const item = this.current;
    if (!item) return;
    const correct = result.verdict !== 'wrong';
    const mistakes = (result.mistakes ?? 0) + (correct ? 0 : 1);
    this.#mistakes += mistakes;

    if (item.attempt === 0) {
      const grade = gradeFor(result);
      for (const id of item.exercise.teaches ?? []) {
        const previous = this.#grades.get(id);
        this.#grades.set(id, previous ? worseGrade(previous, grade) : grade);
      }
    }

    if (correct) {
      this.#combo++;
      this.#bestCombo = Math.max(this.#bestCombo, this.#combo);
      if (this.#combo % XP_RULES.comboLength === 0) this.#combos++;
    } else {
      this.#combo = 0;
    }

    if (correct) {
      this.#cleared++;
      if (item.attempt === 0 && mistakes === 0) this.#firstTry++;
    } else {
      // Try again at the end of the lesson.
      this.#queue = [...this.#queue, { ...item, attempt: item.attempt + 1 }];
    }
  }

  /** Skips the current exercise (e.g. "I can't listen right now"). It doesn't count. */
  skip(): void {
    const item = this.current;
    if (!item) return;
    this.#cleared++;
    // A skipped repetition still counts as a mistake from its first try.
    if (item.attempt === 0) this.#skipped++;
    this.#position++;
  }

  next(): void {
    if (!this.finished) this.#position++;
  }

  /** Right answers in a row so far (0 after a mistake). */
  get combo(): number {
    return this.#combo;
  }

  /** Grade per word or grammar topic ID, for spaced repetition. Skipped exercises don't grade. */
  get grades(): ReadonlyMap<string, Grade> {
    return this.#grades;
  }

  get stats(): SessionStats {
    const counted = this.exercises.length - this.#skipped;
    return {
      exercises: this.exercises.length,
      firstTry: this.#firstTry,
      mistakes: this.#mistakes,
      skipped: this.#skipped,
      accuracy: counted === 0 ? 1 : this.#firstTry / counted,
      bestCombo: this.#bestCombo,
      combos: this.#combos
    };
  }
}

/** Fisher–Yates shuffle into a new array. `random` can be replaced in tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Exercises for a unit checkpoint: a random mix from all lessons of the unit. */
export function checkpointExercises(
  lessons: readonly { exercises: readonly Exercise[] }[],
  count = 12,
  random: () => number = Math.random
): Exercise[] {
  return shuffle(
    lessons.flatMap((lesson) => lesson.exercises),
    random
  ).slice(0, count);
}
