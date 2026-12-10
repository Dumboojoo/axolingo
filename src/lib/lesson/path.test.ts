import { describe, expect, it } from 'vitest';
import type { Course } from '#lib/course/types.ts';
import { CHECKPOINT, buildPath, currentNode, type NodeProgress } from './path.ts';

const lesson = (id: string) => ({ id, title: id, file: `${id}.json`, exercises: [] });
const course = {
  id: 'c',
  units: [
    { id: 'u1', title: 'U1', folder: '01', vocabulary: [], grammar: [], lessons: [lesson('a'), lesson('b')] },
    { id: 'u2', title: 'U2', folder: '02', vocabulary: [], grammar: [], lessons: [lesson('c')] }
  ]
} as unknown as Course;

const done = (unitId: string, nodeId: string): NodeProgress => ({
  courseId: 'c',
  unitId,
  nodeId,
  completions: 1,
  bestAccuracy: 0.9,
  lastCompletedAt: 0
});

const states = (progress: NodeProgress[]) =>
  buildPath(course, progress).map((unit) => unit.nodes.map((node) => `${node.nodeId}:${node.state}`));

describe('buildPath', () => {
  it('starts with the first lesson; everything else is locked', () => {
    expect(states([])).toEqual([
      ['a:current', 'b:locked', `${CHECKPOINT}:locked`],
      ['c:locked', `${CHECKPOINT}:locked`]
    ]);
  });

  it('adds a checkpoint after the lessons of each unit', () => {
    expect(states([done('u1', 'a'), done('u1', 'b')])[0]).toEqual(['a:done', 'b:done', `${CHECKPOINT}:current`]);
  });

  it('moves on to the next unit after the checkpoint', () => {
    expect(states([done('u1', 'a'), done('u1', 'b'), done('u1', CHECKPOINT)])[1]).toEqual([
      'c:current',
      `${CHECKPOINT}:locked`
    ]);
  });

  it('keeps lessons done that were started out of order', () => {
    expect(states([done('u2', 'c')])).toEqual([
      ['a:current', 'b:locked', `${CHECKPOINT}:locked`],
      ['c:done', `${CHECKPOINT}:locked`]
    ]);
  });

  it('counts done nodes per unit and finds the current node', () => {
    const path = buildPath(course, [done('u1', 'a')]);
    expect(path.map((unit) => unit.done)).toEqual([1, 0]);
    expect(currentNode(path)?.nodeId).toBe('b');
  });

  it('has no current node when everything is done', () => {
    const all = ['a', 'b', CHECKPOINT].map((id) => done('u1', id)).concat([done('u2', 'c'), done('u2', CHECKPOINT)]);
    expect(currentNode(buildPath(course, all))).toBeUndefined();
  });

  it('ignores progress of lessons that no longer exist', () => {
    expect(states([done('u1', 'removed')])[0]?.[0]).toBe('a:current');
  });
});
