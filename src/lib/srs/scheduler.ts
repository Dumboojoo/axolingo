/**
 * Spaced repetition with FSRS, the Free Spaced Repetition Scheduler
 * (https://github.com/open-spaced-repetition/ts-fsrs).
 *
 * Every word and grammar topic of a course has its own memory state, a "card".
 * When a lesson, checkpoint or review is finished, each item its exercises
 * practised gets ONE grade (the worst answer of the session), and FSRS works
 * out when the item should come back: soon if it was hard, later and later
 * the better it sits.
 */
import { DefaultScheduler, Rating, type Grade as FsrsGrade } from 'ts-fsrs';
import type { Grade } from './grade.ts';

function createScheduler() {
  return DefaultScheduler({
    // Pinned, so a library update can't switch the model under stored cards.
    version: 'FSRS-7',
    desiredRetention: 0.9,
    // Lessons already repeat mistakes until they're right, so no extra
    // minute-long learning steps: FSRS plans directly in hours and days.
    enableShortTerm: false,
    // Spreads reviews a little, so words learned together don't all come back on the same day.
    enableFuzz: true
  });
}

export type Scheduler = Awaited<ReturnType<typeof createScheduler>>;
/** An FSRS memory state as ts-fsrs returns it. Stored as it is in IndexedDB. */
export type MemoryCard = ReturnType<Scheduler['newCard']>;

let shared: Promise<Scheduler> | undefined;

/** The app's scheduler, created on first use. */
export function getScheduler(): Promise<Scheduler> {
  shared ??= createScheduler();
  return shared;
}

const RATING: Record<Grade, FsrsGrade> = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good };

/**
 * A stored card with its dates turned back into Date objects of this page.
 * ts-fsrs only accepts real Dates; a card that went through JSON (e.g. a
 * backup file) has strings instead.
 */
export function restoreCard(card: MemoryCard): MemoryCard {
  return {
    ...card,
    dueAt: new Date(card.dueAt),
    lastReviewAt: card.lastReviewAt === null ? null : new Date(card.lastReviewAt)
  };
}

/** Applies one grade to an item. Without a card, the item is new and gets its first card. */
export function reviewCard(
  scheduler: Scheduler,
  card: MemoryCard | undefined,
  grade: Grade,
  now: Date
): MemoryCard {
  const current = card ? restoreCard(card) : scheduler.newCard({ now });
  return scheduler.review({ card: current, grade: RATING[grade], now }).card;
}

/** How likely the item is remembered right now, 0–1. 0 for items never practised. */
export function recallProbability(scheduler: Scheduler, card: MemoryCard, now: Date): number {
  if (!card.lastReviewAt || card.reps === 0) return 0;
  const restored = restoreCard(card);
  const elapsedDays = Math.max(0, scheduler.chrono.difference(restored.lastReviewAt!, now));
  return scheduler.model.forgettingCurve(restored, elapsedDays);
}

/**
 * An item "sits securely" when FSRS expects it to stay above 90 % recall for at
 * least a week (stability ≥ 7 days), and it hasn't faded since (recall ≥ 80 %
 * right now). Items fall out again when they aren't practised for a long time.
 */
export const SECURE_STABILITY_DAYS = 7;
export const SECURE_RECALL = 0.8;

export function isSecure(scheduler: Scheduler, card: MemoryCard, now: Date): boolean {
  return card.stability >= SECURE_STABILITY_DAYS && recallProbability(scheduler, card, now) >= SECURE_RECALL;
}
