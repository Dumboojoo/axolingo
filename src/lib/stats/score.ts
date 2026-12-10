/**
 * The language score: how far a learner has come in a language.
 *
 * - The score is the number of words and grammar topics that sit securely
 *   (see `isSecure` in #lib/srs/scheduler.ts), across all installed courses
 *   of the language. A word taught by two courses counts once.
 * - The level (A1–C2) comes from the `level` of the units (or the course):
 *   a level counts as reached when 80 % of its items sit securely, and all
 *   lower levels are reached too.
 */
import type { Course } from '#lib/course/types.ts';
import type { ItemState } from '#lib/db/database.ts';
import { normalize } from '#lib/lesson/answer-check.ts';
import type { MemoryCard } from '#lib/srs/scheduler.ts';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Level = (typeof LEVELS)[number];

/** Share of a level's items that must sit securely to count the level as reached. */
export const LEVEL_REACHED = 0.8;

export interface Tally {
  total: number;
  /** Practised at least once. */
  learned: number;
  secure: number;
}

export interface LevelProgress extends Tally {
  level: Level;
  /** secure / total, 0–1. */
  share: number;
}

export interface LanguageScore {
  score: number;
  words: Tally;
  grammar: Tally;
  /** Levels that have items in the installed courses, lowest first. */
  levels: LevelProgress[];
  /** The highest level reached, if any. */
  reached?: Level;
  /** The level being worked on: the first one not reached yet. */
  next?: LevelProgress;
}

interface Entry {
  kind: 'word' | 'grammar';
  level?: Level;
  learned: boolean;
  secure: boolean;
}

const emptyTally = (): Tally => ({ total: 0, learned: 0, secure: 0 });

function lowerLevel(a: Level | undefined, b: Level | undefined): Level | undefined {
  if (!a || !b) return a ?? b;
  return LEVELS.indexOf(a) <= LEVELS.indexOf(b) ? a : b;
}

/**
 * @param courses all installed courses of ONE target language
 * @param states  item states of these courses
 * @param secure  whether a memory state sits securely right now
 */
export function languageScore(
  courses: readonly Course[],
  states: readonly ItemState[],
  secure: (card: MemoryCard) => boolean
): LanguageScore {
  const stateOf = new Map(states.map((state) => [`${state.courseId}\u0000${state.itemId}`, state]));
  const entries = new Map<string, Entry>();

  function add(key: string, kind: Entry['kind'], level: Level | undefined, state: ItemState | undefined) {
    const entry = entries.get(key) ?? { kind, level, learned: false, secure: false };
    entry.level = lowerLevel(entry.level, level);
    entry.learned ||= state !== undefined;
    entry.secure ||= state !== undefined && secure(state.card);
    entries.set(key, entry);
  }

  for (const course of courses) {
    for (const unit of course.units) {
      const level = unit.level ?? course.level;
      for (const word of unit.vocabulary) {
        // The same word in two courses (or units) counts once.
        add(`w:${normalize(word.target, course.target_language)}`, 'word', level, stateOf.get(`${course.id}\u0000${word.id}`));
      }
      for (const topic of unit.grammar) {
        add(`g:${course.id}:${topic.id}`, 'grammar', level, stateOf.get(`${course.id}\u0000${topic.id}`));
      }
    }
  }

  const words = emptyTally();
  const grammar = emptyTally();
  const byLevel = new Map<Level, Tally>();
  for (const entry of entries.values()) {
    const tallies = [entry.kind === 'word' ? words : grammar];
    if (entry.level) {
      const tally = byLevel.get(entry.level) ?? emptyTally();
      byLevel.set(entry.level, tally);
      tallies.push(tally);
    }
    for (const tally of tallies) {
      tally.total++;
      if (entry.learned) tally.learned++;
      if (entry.secure) tally.secure++;
    }
  }

  const levels: LevelProgress[] = LEVELS.filter((level) => byLevel.has(level)).map((level) => {
    const tally = byLevel.get(level)!;
    return { level, ...tally, share: tally.secure / tally.total };
  });

  let reached: Level | undefined;
  let next: LevelProgress | undefined;
  for (const progress of levels) {
    if (progress.share < LEVEL_REACHED) {
      next = progress;
      break;
    }
    reached = progress.level;
  }

  return { score: words.secure + grammar.secure, words, grammar, levels, reached, next };
}
