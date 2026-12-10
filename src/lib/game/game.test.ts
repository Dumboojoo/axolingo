import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementProgress, type AchievementStats } from './achievements.ts';
import { FREEZE_COST, MAX_FREEZES, earnFreezes, missedDays, recentDays, streakInfo, type DayRecord } from './streak.ts';
import { isPerfect, sessionKind, sessionXp } from './xp.ts';

const stats = (changes: Partial<Parameters<typeof sessionXp>[1]> = {}) => ({
  exercises: 8,
  firstTry: 8,
  mistakes: 0,
  skipped: 0,
  accuracy: 1,
  bestCombo: 8,
  combos: 1,
  ...changes
});

describe('XP', () => {
  it('gives base XP by kind, a bonus for no mistakes and for combos', () => {
    expect(sessionXp('lesson', stats())).toEqual({ base: 10, perfect: 5, combo: 2, total: 17 });
    expect(sessionXp('checkpoint', stats({ mistakes: 2, combos: 0 }))).toEqual({ base: 20, perfect: 0, combo: 0, total: 20 });
    expect(sessionXp('review', stats({ combos: 3 })).total).toBe(10 + 5 + 6);
  });

  it('does not call a session perfect when everything was skipped', () => {
    expect(isPerfect(stats({ skipped: 8 }))).toBe(false);
    expect(isPerfect(stats({ skipped: 2 }))).toBe(true);
  });

  it('knows the kind of a session from its node', () => {
    expect([sessionKind('hello'), sessionKind('#checkpoint'), sessionKind('#review')]).toEqual(['lesson', 'checkpoint', 'review']);
  });
});

const active = (day: string, xp = 10): DayRecord => ({ day, xp, sessions: 1, studyMs: 60_000 });
const frozen = (day: string): DayRecord => ({ day, xp: 0, sessions: 0, studyMs: 0, frozen: true });

describe('streak', () => {
  it('counts days in a row up to today, or up to yesterday while today is still open', () => {
    const days = [active('2026-03-01'), active('2026-03-02'), active('2026-03-03')];
    expect(streakInfo(days, '2026-03-03')).toEqual({ current: 3, longest: 3, activeToday: true });
    expect(streakInfo(days, '2026-03-04')).toEqual({ current: 3, longest: 3, activeToday: false });
    expect(streakInfo(days, '2026-03-05').current).toBe(0);
  });

  it('lets frozen days bridge a gap without counting them', () => {
    const days = [active('2026-03-01'), frozen('2026-03-02'), active('2026-03-03')];
    expect(streakInfo(days, '2026-03-03')).toMatchObject({ current: 2, longest: 2 });
  });

  it('remembers the longest streak', () => {
    const days = ['01', '02', '03', '04', '07', '08'].map((d) => active(`2026-03-${d}`));
    expect(streakInfo(days, '2026-03-08')).toEqual({ current: 2, longest: 4, activeToday: true });
  });

  it('works across months and daylight saving time', () => {
    const days = [active('2026-03-28'), active('2026-03-29'), active('2026-03-30'), active('2026-03-31'), active('2026-04-01')];
    expect(streakInfo(days, '2026-04-01').current).toBe(5);
  });

  it('finds the days missed since the last learning day', () => {
    const days = [active('2026-03-01'), active('2026-03-02')];
    expect(missedDays(days, '2026-03-03')).toEqual([]);
    expect(missedDays(days, '2026-03-05')).toEqual(['2026-03-03', '2026-03-04']);
    expect(missedDays([], '2026-03-05')).toEqual([]);
    expect(missedDays([...days, frozen('2026-03-03')], '2026-03-05')).toEqual(['2026-03-04']);
  });

  it('describes the last 7 days', () => {
    const week = recentDays([active('2026-03-02'), frozen('2026-03-03')], '2026-03-04');
    expect(week.map((d) => d.state)).toEqual(['missed', 'missed', 'missed', 'missed', 'active', 'frozen', 'missed']);
    expect(week.at(-1)!.day).toBe('2026-03-04');
  });

  it('earns freezes with XP, up to the maximum', () => {
    expect(earnFreezes(0, 90, 15)).toEqual({ freezes: 1, progressXp: 5 });
    expect(earnFreezes(0, 0, 2 * FREEZE_COST + 50)).toEqual({ freezes: MAX_FREEZES, progressXp: 0 });
    expect(earnFreezes(MAX_FREEZES, 0, 50)).toEqual({ freezes: MAX_FREEZES, progressXp: 0 });
    expect(earnFreezes(1, 20, 30)).toEqual({ freezes: 1, progressXp: 50 });
  });
});

describe('achievements', () => {
  const none: AchievementStats = {
    lessons: 0,
    checkpoints: 0,
    reviews: 0,
    perfect: 0,
    bestCombo: 0,
    longestStreak: 0,
    totalXp: 0,
    goalDays: 0,
    words: 0,
    ownCourses: 0
  };

  it('has unique IDs', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('shows progress capped at the target', () => {
    const progress = achievementProgress({ ...none, lessons: 1, longestStreak: 5, words: 1000 });
    const byId = new Map(progress.map((p) => [p.achievement.id, p]));
    expect(byId.get('first-lesson')).toMatchObject({ value: 1, done: true });
    expect(byId.get('streak-3')?.done).toBe(true);
    expect(byId.get('streak-7')).toMatchObject({ value: 5, done: false });
    expect(byId.get('words-500')).toMatchObject({ value: 500, done: true });
    expect(byId.get('own-course')?.done).toBe(false);
  });
});
