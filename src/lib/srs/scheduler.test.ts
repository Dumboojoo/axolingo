import { describe, expect, it } from 'vitest';
import { gradeFor, worseGrade } from './grade.ts';
import { getScheduler, isSecure, recallProbability, reviewCard, type MemoryCard } from './scheduler.ts';

const DAY = 86_400_000;
const start = new Date('2026-03-02T09:00:00Z');
const after = (days: number) => new Date(start.getTime() + days * DAY);

describe('FSRS scheduler', () => {
  it('plans a new item that went well a few days ahead', async () => {
    const scheduler = await getScheduler();
    const card = reviewCard(scheduler, undefined, 'good', start);
    expect(card.reps).toBe(1);
    const days = (card.dueAt.getTime() - start.getTime()) / DAY;
    expect(days).toBeGreaterThanOrEqual(1);
    expect(days).toBeLessThan(10);
  });

  it('brings a wrong item back much sooner than a right one', async () => {
    const scheduler = await getScheduler();
    const good = reviewCard(scheduler, undefined, 'good', start);
    const hard = reviewCard(scheduler, undefined, 'hard', start);
    const again = reviewCard(scheduler, undefined, 'again', start);
    expect(again.dueAt.getTime()).toBeLessThan(hard.dueAt.getTime());
    expect(hard.dueAt.getTime()).toBeLessThan(good.dueAt.getTime());
  });

  it('grows the interval with every successful review', async () => {
    const scheduler = await getScheduler();
    let card: MemoryCard | undefined;
    let now = start;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      card = reviewCard(scheduler, card, 'good', now);
      intervals.push(card.dueAt.getTime() - now.getTime());
      now = card.dueAt;
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]!).toBeGreaterThan(intervals[i - 1]!);
  });

  it('survives a round trip through structured cloning (IndexedDB)', async () => {
    const scheduler = await getScheduler();
    const card = structuredClone(reviewCard(scheduler, undefined, 'good', start));
    const next = reviewCard(scheduler, card, 'good', card.dueAt);
    expect(next.reps).toBe(2);
  });

  it('accepts cards whose dates went through JSON (e.g. a backup file)', async () => {
    const scheduler = await getScheduler();
    const card = reviewCard(scheduler, undefined, 'good', start);
    const fromJson = JSON.parse(JSON.stringify(card)) as MemoryCard;
    expect(typeof fromJson.dueAt).toBe('string');
    expect(reviewCard(scheduler, fromJson, 'good', card.dueAt).reps).toBe(2);
    expect(recallProbability(scheduler, fromJson, after(1))).toBeCloseTo(recallProbability(scheduler, card, after(1)));
  });

  it('estimates recall: 0 for new items, high right after a review, fading later', async () => {
    const scheduler = await getScheduler();
    expect(recallProbability(scheduler, scheduler.newCard({ now: start }), start)).toBe(0);
    const card = reviewCard(scheduler, undefined, 'good', start);
    const soon = recallProbability(scheduler, card, after(0.01));
    const later = recallProbability(scheduler, card, after(60));
    expect(soon).toBeGreaterThan(0.95);
    expect(later).toBeLessThan(soon);
  });

  it('counts an item as secure only after spaced reviews, and not after a long break', async () => {
    const scheduler = await getScheduler();
    const first = reviewCard(scheduler, undefined, 'good', start);
    expect(isSecure(scheduler, first, after(0.1))).toBe(false);

    // A second good review a few days later makes it secure…
    const second = reviewCard(scheduler, first, 'good', first.dueAt);
    expect(second.stability).toBeGreaterThanOrEqual(7);
    expect(isSecure(scheduler, second, new Date(second.lastReviewAt!.getTime() + DAY))).toBe(true);
    // …also when its next review is due (recall ≈ 90 %)…
    expect(isSecure(scheduler, second, second.dueAt)).toBe(true);
    // …but not after a year without practice.
    expect(isSecure(scheduler, second, new Date(second.lastReviewAt!.getTime() + 400 * DAY))).toBe(false);
  });

  it('keeps the worse grade', () => {
    expect(worseGrade('good', 'hard')).toBe('hard');
    expect(worseGrade('again', 'good')).toBe('again');
    expect(worseGrade('good', 'good')).toBe('good');
  });

  it('grades answers: slips are hard, mistakes are again', () => {
    expect(gradeFor({ verdict: 'correct' })).toBe('good');
    expect(gradeFor({ verdict: 'typo' })).toBe('hard');
    expect(gradeFor({ verdict: 'accent' })).toBe('hard');
    expect(gradeFor({ verdict: 'correct', mistakes: 1 })).toBe('hard');
    expect(gradeFor({ verdict: 'wrong' })).toBe('again');
  });
});
