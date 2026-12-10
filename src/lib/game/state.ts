/**
 * The learner's game state, put together from the database: today's XP and
 * daily goal, the streak, freezes and achievements.
 */
import { listCourses } from '#lib/db/courses.ts';
import { getAchievementRecords, getDays, getProfile, saveUnlocked } from '#lib/db/game.ts';
import { getDatabase, type AchievementRecord, type AxolingoDatabase } from '#lib/db/database.ts';
import { REVIEW, CHECKPOINT } from '#lib/lesson/path.ts';
import { localDay } from '#lib/stats/days.ts';
import { ACHIEVEMENTS, achievementProgress, type Achievement, type AchievementStats } from './achievements.ts';
import { FREEZE_COST, MAX_FREEZES, recentDays, streakInfo, type DayState, type StreakInfo } from './streak.ts';
import { isPerfect } from './xp.ts';

export interface GameState {
  today: string;
  xpToday: number;
  streak: StreakInfo;
  freezes: number;
  /** XP still needed for the next freeze (0 when the freezes are full). */
  freezeXpLeft: number;
  totalXp: number;
  week: { day: string; state: DayState }[];
}

export async function loadGameState(
  now: Date = new Date(),
  db: AxolingoDatabase = getDatabase()
): Promise<GameState> {
  const today = localDay(now);
  const [days, profile] = await Promise.all([getDays(db), getProfile(db)]);
  return {
    today,
    xpToday: days.find((record) => record.day === today)?.xp ?? 0,
    streak: streakInfo(days, today),
    freezes: profile.freezes,
    freezeXpLeft: profile.freezes < MAX_FREEZES ? FREEZE_COST - profile.freezeXp : 0,
    totalXp: days.reduce((sum, record) => sum + record.xp, 0),
    week: recentDays(days, today)
  };
}

export async function achievementStats(goal: number, db: AxolingoDatabase = getDatabase()): Promise<AchievementStats> {
  const [courses, days, sessions, states] = await Promise.all([
    listCourses(db),
    getDays(db),
    db.sessions.toArray(),
    db.items.toArray()
  ]);

  const words = new Set(
    courses.flatMap((installed) =>
      installed.course.units.flatMap((unit) => unit.vocabulary.map((word) => `${installed.id}\u0000${word.id}`))
    )
  );
  const lessons = sessions.filter((session) => session.nodeId !== REVIEW);

  return {
    lessons: lessons.filter((session) => session.nodeId !== CHECKPOINT).length,
    checkpoints: lessons.filter((session) => session.nodeId === CHECKPOINT).length,
    reviews: sessions.length - lessons.length,
    perfect: lessons.filter(isPerfect).length,
    bestCombo: Math.max(0, ...sessions.map((session) => session.bestCombo ?? 0)),
    longestStreak: streakInfo(days, localDay(new Date())).longest,
    totalXp: days.reduce((sum, record) => sum + record.xp, 0),
    goalDays: days.filter((record) => record.sessions > 0 && record.xp >= goal).length,
    words: states.filter((state) => words.has(`${state.courseId}\u0000${state.itemId}`)).length,
    ownCourses: courses.filter((installed) => installed.source.type !== 'bundled').length
  };
}

/**
 * Checks all achievements and stores the newly reached ones. `seen` says
 * whether the caller shows them itself (the result screen does); otherwise a
 * notification picks them up. Returns the new achievements.
 */
export async function unlockAchievements(
  goal: number,
  options: { seen: boolean; now?: Date } = { seen: false },
  db: AxolingoDatabase = getDatabase()
): Promise<Achievement[]> {
  const reached = achievementProgress(await achievementStats(goal, db))
    .filter((progress) => progress.done)
    .map((progress) => progress.achievement.id);
  const fresh = await saveUnlocked(reached, { now: (options.now ?? new Date()).getTime(), seen: options.seen }, db);
  return ACHIEVEMENTS.filter((achievement) => fresh.includes(achievement.id));
}

export interface AchievementOverview {
  achievement: Achievement;
  value: number;
  record?: AchievementRecord;
}

/** Every achievement with its progress and, if unlocked, when. */
export async function listAchievements(
  goal: number,
  db: AxolingoDatabase = getDatabase()
): Promise<AchievementOverview[]> {
  const [stats, records] = await Promise.all([achievementStats(goal, db), getAchievementRecords(db)]);
  const byId = new Map(records.map((record) => [record.id, record]));
  return achievementProgress(stats).map(({ achievement, value }) => ({
    achievement,
    value,
    record: byId.get(achievement.id)
  }));
}
