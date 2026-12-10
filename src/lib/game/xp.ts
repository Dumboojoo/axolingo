/**
 * XP: points for finished sessions. Rules (also shown on the result screen):
 *
 * - a lesson or a review gives 10 XP, a checkpoint 20 XP;
 * - a session without any mistake gives 5 XP extra;
 * - every 5 right answers in a row (a combo) give 2 XP extra.
 *
 * XP only measure effort; nothing can be bought with them.
 */
import { CHECKPOINT, REVIEW } from '#lib/lesson/path.ts';
import type { SessionStats } from '#lib/lesson/session.svelte.ts';

export type SessionKind = 'lesson' | 'checkpoint' | 'review';

export const XP_RULES = {
  lesson: 10,
  checkpoint: 20,
  review: 10,
  perfect: 5,
  /** A combo bonus every this many right answers in a row… */
  comboLength: 5,
  /** …worth this much. */
  combo: 2
} as const;

export interface XpBreakdown {
  base: number;
  perfect: number;
  combo: number;
  total: number;
}

export function sessionKind(nodeId: string): SessionKind {
  return nodeId === REVIEW ? 'review' : nodeId === CHECKPOINT ? 'checkpoint' : 'lesson';
}

/** No mistakes at all, and at least one exercise not skipped. */
export function isPerfect(stats: Pick<SessionStats, 'mistakes' | 'skipped' | 'exercises'>): boolean {
  return stats.mistakes === 0 && stats.skipped < stats.exercises;
}

export function sessionXp(kind: SessionKind, stats: SessionStats): XpBreakdown {
  const base = XP_RULES[kind];
  const perfect = isPerfect(stats) ? XP_RULES.perfect : 0;
  const combo = stats.combos * XP_RULES.combo;
  return { base, perfect, combo, total: base + perfect + combo };
}
