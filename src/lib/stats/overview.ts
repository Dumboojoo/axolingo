/**
 * Everything the statistics page shows for one language, loaded from the
 * database. Each time the score is worked out, it's stored for today, which
 * builds up the history chart.
 */
import type { InstalledCourse, ScoreSnapshot } from '#lib/db/database.ts';
import { getItemStates, getScoreHistory, getSessions, saveScore } from '#lib/db/learning.ts';
import { getScheduler, isSecure } from '#lib/srs/scheduler.ts';
import { localDay } from './days.ts';
import { languageScore, type LanguageScore } from './score.ts';
import { learningStats, type LearningStats } from './statistics.ts';

export interface LanguageOverview {
  language: string;
  courses: InstalledCourse[];
  score: LanguageScore;
  stats: LearningStats;
  /** Stored daily scores, oldest first (today included). */
  history: ScoreSnapshot[];
}

/** Target languages of the installed courses, each once. */
export function targetLanguages(courses: readonly InstalledCourse[]): string[] {
  return [...new Set(courses.map((installed) => installed.course.target_language))];
}

async function computeScore(language: string, courses: readonly InstalledCourse[], now: Date) {
  const own = courses.filter((installed) => installed.course.target_language === language);
  const ids = own.map((installed) => installed.id);
  const [scheduler, states] = await Promise.all([getScheduler(), getItemStates(ids)]);
  const score = languageScore(
    own.map((installed) => installed.course),
    states,
    (card) => isSecure(scheduler, card, now)
  );
  if (score.words.learned + score.grammar.learned > 0) {
    await saveScore({
      language,
      day: localDay(now),
      score: score.score,
      words: score.words.secure,
      grammar: score.grammar.secure
    });
  }
  return { own, ids, states, score };
}

/** Works out and stores today's score of a language, e.g. after a lesson. */
export async function updateScore(
  language: string,
  courses: readonly InstalledCourse[],
  now: Date = new Date()
): Promise<LanguageScore> {
  return (await computeScore(language, courses, now)).score;
}

export async function loadOverview(
  language: string,
  courses: readonly InstalledCourse[],
  now: Date = new Date()
): Promise<LanguageOverview> {
  const { own, ids, states, score } = await computeScore(language, courses, now);
  const [sessions, history] = await Promise.all([getSessions(ids), getScoreHistory(language)]);
  return {
    language,
    courses: own,
    score,
    stats: learningStats(
      own.map((installed) => installed.course),
      sessions,
      states
    ),
    history
  };
}
