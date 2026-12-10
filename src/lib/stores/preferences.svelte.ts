/**
 * Learning preferences: the daily goal (XP per day) and whether sounds play.
 * Stored in localStorage like the theme, so they're there before the first paint.
 */
import { readSetting, writeSetting } from './storage';

export const DAILY_GOALS = [10, 20, 50, 100] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];
const DEFAULT_GOAL: DailyGoal = 20;

function readGoal(): DailyGoal {
  const saved = Number(readSetting('goal'));
  return (DAILY_GOALS as readonly number[]).includes(saved) ? (saved as DailyGoal) : DEFAULT_GOAL;
}

const preferences = $state({ goal: readGoal(), sound: readSetting('sound') !== 'off' });

export function getDailyGoal(): DailyGoal {
  return preferences.goal;
}

export function setDailyGoal(goal: DailyGoal): void {
  preferences.goal = goal;
  writeSetting('goal', String(goal));
}

export function soundEnabled(): boolean {
  return preferences.sound;
}

export function setSoundEnabled(on: boolean): void {
  preferences.sound = on;
  writeSetting('sound', on ? 'on' : 'off');
}
