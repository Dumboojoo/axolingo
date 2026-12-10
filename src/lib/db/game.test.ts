// fake-indexeddb provides IndexedDB in Node. It must be loaded before Dexie.
import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { FREEZE_COST } from '#lib/game/streak.ts';
import { loadGameState, unlockAchievements } from '#lib/game/state.ts';
import { localDay } from '#lib/stats/days.ts';
import { openDatabase, type AxolingoDatabase } from './database.ts';
import { applyFreezes, getProfile, markSeen } from './game.ts';
import { recordSession } from './progress.ts';

let db: AxolingoDatabase;
let testRun = 0;

beforeEach(() => {
  db = openDatabase(`axolingo-game-test-${++testRun}`);
});

/** Noon on a day of March 2026, local time. */
const march = (day: number) => new Date(2026, 2, day, 12);

function session(at: Date, xp: number, nodeId = 'hello', mistakes = 0) {
  return {
    courseId: 'c',
    unitId: 'u',
    nodeId,
    startedAt: at.getTime() - 120_000,
    finishedAt: at.getTime(),
    stats: { exercises: 5, firstTry: 5 - mistakes, mistakes, skipped: 0, accuracy: 1, bestCombo: 5, combos: 1 },
    xp
  };
}

describe('day activity and streak', () => {
  it('adds up XP, sessions and study time per day', async () => {
    await recordSession(session(march(2), 17), db);
    await recordSession(session(march(2), 12), db);
    await recordSession(session(march(3), 10), db);

    expect(await db.days.get(localDay(march(2)))).toEqual({ day: '2026-03-02', xp: 29, sessions: 2, studyMs: 240_000 });
    const state = await loadGameState(march(3), db);
    expect(state).toMatchObject({ xpToday: 10, totalXp: 39, streak: { current: 2, activeToday: true } });
  });

  it('earns a freeze every FREEZE_COST XP', async () => {
    await recordSession(session(march(1), FREEZE_COST - 10), db);
    expect(await getProfile(db)).toMatchObject({ freezes: 0, freezeXp: FREEZE_COST - 10 });
    await recordSession(session(march(1), 15), db);
    expect(await getProfile(db)).toMatchObject({ freezes: 1, freezeXp: 5 });
  });

  it('uses freezes for missed days, only if there are enough for all of them', async () => {
    await recordSession(session(march(1), 2 * FREEZE_COST), db); // two freezes
    expect((await getProfile(db)).freezes).toBe(2);

    // Three days missed: two freezes aren't enough, nothing is used.
    expect(await applyFreezes(march(5), db)).toEqual([]);
    expect((await getProfile(db)).freezes).toBe(2);

    // One day missed: one freeze saves it, and calling again changes nothing.
    expect(await applyFreezes(march(3), db)).toEqual(['2026-03-02']);
    expect(await applyFreezes(march(3), db)).toEqual([]);
    expect((await getProfile(db)).freezes).toBe(1);

    await recordSession(session(march(3), 10), db);
    expect((await loadGameState(march(3), db)).streak).toMatchObject({ current: 2, activeToday: true });
    expect((await loadGameState(march(3), db)).week.slice(-3).map((d) => d.state)).toEqual(['active', 'frozen', 'active']);
  });
});

describe('achievements', () => {
  it('unlocks each achievement once and remembers whether it was shown', async () => {
    await recordSession(session(march(1), 17), db);
    const first = await unlockAchievements(20, { seen: true, now: march(1) }, db);
    expect(first.map((a) => a.id)).toEqual(expect.arrayContaining(['first-lesson', 'perfect']));
    expect(first.map((a) => a.id)).not.toContain('goal'); // 17 < 20 XP

    await recordSession(session(march(1), 10, '#review', 1), db);
    const second = await unlockAchievements(20, { seen: false, now: march(1) }, db);
    expect(second.map((a) => a.id).sort()).toEqual(['goal', 'review']);

    expect((await db.achievements.get('review'))?.seen).toBe(false);
    await markSeen(['review'], db);
    expect((await db.achievements.get('review'))?.seen).toBe(true);
    expect(await unlockAchievements(20, { seen: false }, db)).toEqual([]);
  });
});

describe('upgrade to version 4', () => {
  it('builds the day activity from sessions saved before', async () => {
    const name = `axolingo-upgrade-${++testRun}`;
    const old = new Dexie(name);
    old.version(1).stores({ courses: 'id', courseFiles: '[courseId+path], courseId' });
    old.version(2).stores({ progress: '[courseId+unitId+nodeId], courseId', sessions: '++id, courseId, finishedAt' });
    old.version(3).stores({ items: '[courseId+itemId], courseId', scores: '[language+day], language' });
    const base = { courseId: 'c', unitId: 'u', exercises: 4, firstTry: 4, skipped: 0, accuracy: 1 };
    await old.table('sessions').bulkAdd([
      { ...base, nodeId: 'hello', startedAt: march(1).getTime() - 60_000, finishedAt: march(1).getTime(), mistakes: 0 },
      { ...base, nodeId: '#checkpoint', startedAt: march(1).getTime(), finishedAt: march(1).getTime(), mistakes: 1 },
      { ...base, nodeId: '#review', startedAt: march(2).getTime(), finishedAt: march(2).getTime(), mistakes: 0 }
    ]);
    old.close();

    const upgraded = openDatabase(name);
    const days = await upgraded.days.toArray();
    expect(days).toEqual([
      { day: '2026-03-01', xp: 15 + 20, sessions: 2, studyMs: 60_000 },
      { day: '2026-03-02', xp: 15, sessions: 1, studyMs: 0 }
    ]);
  });
});
