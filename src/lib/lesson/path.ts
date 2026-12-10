/**
 * The learning path: every unit's lessons, followed by a checkpoint that mixes
 * exercises from the whole unit.
 *
 * Nodes are worked through in order. The first node that isn't done yet is
 * "current"; later nodes are "locked" (they can still be started on purpose,
 * because nobody should be stopped from learning).
 */
import type { Course, Unit } from '#lib/course/types.ts';

/** Node ID of a unit's checkpoint. Lesson IDs can't start with "#", so it never collides. */
export const CHECKPOINT = '#checkpoint';
/** Node ID stored for review sessions, which aren't part of the path. */
export const REVIEW = '#review';

export type NodeState = 'done' | 'current' | 'locked';

export interface NodeProgress {
  courseId: string;
  unitId: string;
  /** A lesson ID or CHECKPOINT. */
  nodeId: string;
  completions: number;
  /** Best accuracy so far, 0–1. */
  bestAccuracy: number;
  lastCompletedAt: number;
}

export interface PathNode {
  unitId: string;
  nodeId: string;
  kind: 'lesson' | 'checkpoint';
  title: string;
  state: NodeState;
  completions: number;
  bestAccuracy: number;
}

export interface PathUnit {
  unit: Unit;
  /** 0-based position in the course. */
  index: number;
  nodes: PathNode[];
  done: number;
}

export function progressKey(unitId: string, nodeId: string): string {
  return `${unitId}/${nodeId}`;
}

export function buildPath(course: Course, progress: readonly NodeProgress[]): PathUnit[] {
  const byKey = new Map(progress.map((entry) => [progressKey(entry.unitId, entry.nodeId), entry]));
  let currentFound = false;

  return course.units.map((unit, index) => {
    const nodes: PathNode[] = [
      ...unit.lessons.map((lesson) => ({ nodeId: lesson.id, kind: 'lesson' as const, title: lesson.title })),
      { nodeId: CHECKPOINT, kind: 'checkpoint' as const, title: unit.title }
    ].map((node) => {
      const entry = byKey.get(progressKey(unit.id, node.nodeId));
      let state: NodeState = 'locked';
      if (entry && entry.completions > 0) {
        state = 'done';
      } else if (!currentFound) {
        state = 'current';
        currentFound = true;
      }
      return {
        ...node,
        unitId: unit.id,
        state,
        completions: entry?.completions ?? 0,
        bestAccuracy: entry?.bestAccuracy ?? 0
      };
    });

    return { unit, index, nodes, done: nodes.filter((node) => node.state === 'done').length };
  });
}

/** The node to continue with, or undefined when the whole course is done. */
export function currentNode(path: readonly PathUnit[]): PathNode | undefined {
  for (const unit of path) {
    const node = unit.nodes.find((candidate) => candidate.state === 'current');
    if (node) return node;
  }
  return undefined;
}
