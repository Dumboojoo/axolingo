/**
 * The streak ("flame"): days in a row with at least one finished lesson,
 * checkpoint or review.
 *
 * A streak freeze saves the streak on a day without learning. Freezes are
 * earned with XP (one every FREEZE_COST XP, at most MAX_FREEZES at a time),
 * never bought. When the app notices missed days and there are enough freezes
 * for all of them, it uses them automatically; a frozen day keeps the streak
 * alive but doesn't add to it.
 */
import { addDays } from '#lib/stats/days.ts';

export const FREEZE_COST = 100;
export const MAX_FREEZES = 2;

/** Activity of one calendar day. */
export interface DayRecord {
  /** Local date, `YYYY-MM-DD`. */
  day: string;
  xp: number;
  /** Finished sessions; 0 for a day saved by a freeze. */
  sessions: number;
  studyMs: number;
  /** Saved by a streak freeze. */
  frozen?: boolean;
}

export interface StreakInfo {
  /** Days learned in the current streak (frozen days don't count). */
  current: number;
  longest: number;
  /** Learned today already, so the flame is safe for today. */
  activeToday: boolean;
}

export type DayState = 'active' | 'frozen' | 'missed';

const isActive = (record: DayRecord | undefined) => (record?.sessions ?? 0) > 0;
const keepsStreak = (record: DayRecord | undefined) => isActive(record) || record?.frozen === true;

export function streakInfo(records: readonly DayRecord[], today: string): StreakInfo {
  const byDay = new Map(records.map((record) => [record.day, record]));
  const activeToday = isActive(byDay.get(today));

  // Today doesn't break the streak yet: there is still time to learn.
  let current = 0;
  for (let day = activeToday ? today : addDays(today, -1); keepsStreak(byDay.get(day)); day = addDays(day, -1)) {
    if (isActive(byDay.get(day))) current++;
  }

  let longest = 0;
  let run = 0;
  let previous: string | undefined;
  for (const record of [...records].sort((a, b) => a.day.localeCompare(b.day))) {
    if (!keepsStreak(record)) continue;
    if (previous === undefined || addDays(previous, 1) !== record.day) run = 0;
    if (isActive(record)) run++;
    longest = Math.max(longest, run);
    previous = record.day;
  }

  return { current, longest: Math.max(longest, current), activeToday };
}

/**
 * Days between the last day of the streak and today that nobody learned on,
 * oldest first. Empty when there was no learning yet or nothing was missed.
 */
export function missedDays(records: readonly DayRecord[], today: string): string[] {
  const last = records
    .filter((record) => record.day < today && keepsStreak(record))
    .map((record) => record.day)
    .sort()
    .at(-1);
  const missed: string[] = [];
  if (!last) return missed;
  for (let day = addDays(last, 1); day < today; day = addDays(day, 1)) missed.push(day);
  return missed;
}

/** What happened on each of the `count` days up to today, oldest first. */
export function recentDays(records: readonly DayRecord[], today: string, count = 7): { day: string; state: DayState }[] {
  const byDay = new Map(records.map((record) => [record.day, record]));
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(today, index - count + 1);
    const record = byDay.get(day);
    return { day, state: isActive(record) ? 'active' : record?.frozen ? 'frozen' : 'missed' };
  });
}

/** Adds XP towards the next freeze. Freezes stop growing at MAX_FREEZES (extra XP doesn't count then). */
export function earnFreezes(freezes: number, progressXp: number, xp: number): { freezes: number; progressXp: number } {
  if (freezes >= MAX_FREEZES) return { freezes, progressXp: 0 };
  let total = progressXp + xp;
  let count = freezes;
  while (total >= FREEZE_COST && count < MAX_FREEZES) {
    total -= FREEZE_COST;
    count++;
  }
  return { freezes: count, progressXp: count >= MAX_FREEZES ? 0 : total };
}
