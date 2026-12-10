/**
 * Achievements: badges for milestones. Each one compares a number from the
 * learner's history with a target, so it can also show progress ("3 / 7").
 * Once unlocked, an achievement stays, even if the course it came from is
 * deleted later.
 */
import type { IconName } from '#lib/components/Icon.svelte';

/** Numbers the achievements are measured against. */
export interface AchievementStats {
  lessons: number;
  checkpoints: number;
  reviews: number;
  /** Lessons and checkpoints without any mistake. */
  perfect: number;
  bestCombo: number;
  longestStreak: number;
  totalXp: number;
  /** Days on which the daily goal was reached. */
  goalDays: number;
  /** Words practised at least once. */
  words: number;
  /** Installed courses that didn't come with the app. */
  ownCourses: number;
}

/**
 * A family shares its texts: `achievement.<family>.title` and `.text`, both
 * with `{count}` = the target.
 */
export type AchievementFamily =
  | 'first_lesson'
  | 'perfect'
  | 'checkpoint'
  | 'review'
  | 'combo'
  | 'goal'
  | 'own_course'
  | 'streak'
  | 'words'
  | 'xp';

export interface Achievement {
  id: string;
  family: AchievementFamily;
  target: number;
  icon: IconName;
  value: (stats: AchievementStats) => number;
}

function tiers(
  family: AchievementFamily,
  icon: IconName,
  targets: number[],
  value: (stats: AchievementStats) => number
): Achievement[] {
  return targets.map((target) => ({ id: `${family}-${target}`, family, target, icon, value }));
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-lesson', family: 'first_lesson', target: 1, icon: 'star', value: (s) => s.lessons },
  { id: 'perfect', family: 'perfect', target: 1, icon: 'check', value: (s) => s.perfect },
  { id: 'checkpoint', family: 'checkpoint', target: 1, icon: 'trophy', value: (s) => s.checkpoints },
  { id: 'review', family: 'review', target: 1, icon: 'refresh', value: (s) => s.reviews },
  { id: 'combo-10', family: 'combo', target: 10, icon: 'bolt', value: (s) => s.bestCombo },
  { id: 'goal', family: 'goal', target: 1, icon: 'target', value: (s) => s.goalDays },
  { id: 'own-course', family: 'own_course', target: 1, icon: 'folder', value: (s) => s.ownCourses },
  ...tiers('streak', 'flame', [3, 7, 30, 100], (s) => s.longestStreak),
  ...tiers('words', 'book', [10, 50, 100, 500], (s) => s.words),
  ...tiers('xp', 'bolt', [100, 1000, 5000], (s) => s.totalXp)
];

export interface AchievementProgress {
  achievement: Achievement;
  /** Capped at the target. */
  value: number;
  done: boolean;
}

export function achievementProgress(stats: AchievementStats): AchievementProgress[] {
  return ACHIEVEMENTS.map((achievement) => {
    const value = achievement.value(stats);
    return { achievement, value: Math.min(value, achievement.target), done: value >= achievement.target };
  });
}
