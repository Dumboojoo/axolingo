/**
 * Storage of the game state: day activity, streak freezes and achievements.
 */
import { missedDays, type DayRecord } from '#lib/game/streak.ts';
import { localDay } from '#lib/stats/days.ts';
import { getDatabase, type AchievementRecord, type AxolingoDatabase, type ProfileRecord } from './database.ts';

export function getDays(db: AxolingoDatabase = getDatabase()): Promise<DayRecord[]> {
  return db.days.toArray();
}

export async function getProfile(db: AxolingoDatabase = getDatabase()): Promise<ProfileRecord> {
  return (await db.profile.get('me')) ?? { id: 'me', freezes: 0, freezeXp: 0 };
}

/**
 * Uses streak freezes for the days missed since the last learning day, if there
 * are enough freezes for all of them. Safe to call any time (also repeatedly).
 * Returns the days that were saved.
 */
export async function applyFreezes(now: Date = new Date(), db: AxolingoDatabase = getDatabase()): Promise<string[]> {
  const today = localDay(now);
  return db.transaction('rw', db.days, db.profile, async () => {
    const missed = missedDays(await db.days.toArray(), today);
    const profile = (await db.profile.get('me')) ?? { id: 'me', freezes: 0, freezeXp: 0 };
    if (missed.length === 0 || missed.length > profile.freezes) return [];
    await db.days.bulkPut(missed.map((day) => ({ day, xp: 0, sessions: 0, studyMs: 0, frozen: true })));
    await db.profile.put({ ...profile, freezes: profile.freezes - missed.length });
    return missed;
  });
}

export function getAchievementRecords(db: AxolingoDatabase = getDatabase()): Promise<AchievementRecord[]> {
  return db.achievements.toArray();
}

/** Stores newly unlocked achievements. Already unlocked ones stay as they are. */
export async function saveUnlocked(
  ids: readonly string[],
  options: { now: number; seen: boolean },
  db: AxolingoDatabase = getDatabase()
): Promise<string[]> {
  return db.transaction('rw', db.achievements, async () => {
    const existing = new Set((await db.achievements.toArray()).map((record) => record.id));
    const fresh = ids.filter((id) => !existing.has(id));
    await db.achievements.bulkAdd(fresh.map((id) => ({ id, unlockedAt: options.now, seen: options.seen })));
    return fresh;
  });
}

export async function markSeen(ids: readonly string[], db: AxolingoDatabase = getDatabase()): Promise<void> {
  await db.achievements.where('id').anyOf(ids).modify({ seen: true });
}
