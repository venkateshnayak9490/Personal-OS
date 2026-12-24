import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog, SectionNode, Task, WorkoutSession } from './types';
import { computeProgress, levelOf, XP, type ProgressInput } from './xp';

const base = { createdAt: 0, updatedAt: 0, version: 1, deviceId: 'd' };
const node = (id: string, parentId?: string, moduleKey?: string) =>
  ({ ...base, id, title: id, parentId, moduleKey, order: id, hidden: false, config: {} }) as SectionNode;
const task = (id: string, extra: Partial<Task>) =>
  ({
    ...base,
    id,
    title: id,
    status: 'completed',
    kind: 'general',
    priority: 3,
    tags: [],
    custom: {},
    order: id,
    ...extra,
  }) as Task;
const empty: ProgressInput = {
  nodes: [],
  tasks: [],
  habits: [],
  habitLogs: [],
  focus: [],
  workouts: [],
  writing: [],
  reviews: [],
  journal: [],
  chapters: [],
};

describe('levels', () => {
  it('start at 0, 100, 300, 600 experience', () => {
    expect(levelOf(0)).toEqual({ level: 1, xp: 0, into: 0, need: 100 });
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(100)).toEqual({ level: 2, xp: 100, into: 0, need: 200 });
    expect(levelOf(650)).toMatchObject({ level: 4, into: 50, need: 400 });
  });
});

describe('experience, honestly', () => {
  it('counts only what really happened', () => {
    const p = computeProgress({
      ...empty,
      nodes: [node('work'), node('thesis', 'work', 'thesis'), node('self'), node('gym', 'self', 'fitness')],
      tasks: [
        task('done', { nodeId: 'thesis' }),
        task('skipped', { nodeId: 'thesis', status: 'skipped' }),
        task('cancelled', { nodeId: 'thesis', status: 'cancelled' }),
        task('open', { nodeId: 'thesis', status: 'not_started' }),
        task('deleted', { nodeId: 'thesis', deletedAt: 1 }),
        task('sub', { nodeId: 'thesis', parentTaskId: 'done' }),
      ],
      workouts: [
        { ...base, id: 'w1', date: '2026-12-07', title: 'Push', nodeId: 'gym', endedAt: 5 },
        { ...base, id: 'w2', date: '2026-12-08', title: 'Pull', nodeId: 'gym' }, // never ended
      ] as WorkoutSession[],
    });
    expect(p.overall.xp).toBe(XP.task + XP.workout);
    expect(p.sections.get('work')?.xp).toBe(XP.task);
    expect(p.sections.get('self')?.xp).toBe(XP.workout);
    expect(p.attributes.intellect.xp).toBe(XP.task);
    expect(p.attributes.strength.xp).toBe(XP.workout);
  });

  it('habit days done become skill ranks; skipped and rest days do not', () => {
    const habit = {
      ...base,
      id: 'h',
      title: 'Read',
      target: { kind: 'daily' },
      restDaysAllowed: true,
      order: 'a',
    } as unknown as Habit;
    const log = (d: number, status: HabitLog['status']) =>
      ({
        ...base,
        id: `l${d}`,
        habitId: 'h',
        date: `2026-12-${String(d).padStart(2, '0')}`,
        status,
      }) as HabitLog;
    const p = computeProgress({
      ...empty,
      habits: [habit],
      habitLogs: [...[1, 2, 3, 4, 5, 6, 7].map((d) => log(d, 'done')), log(8, 'skipped'), log(9, 'rest')],
    });
    expect(p.overall.xp).toBe(7 * XP.habitDay);
    expect(p.skills[0]).toMatchObject({ days: 7, rank: 'Apprentice', next: 30 });
  });

  it('achievements are recomputed from records, with how far along they are', () => {
    const p = computeProgress({
      ...empty,
      tasks: Array.from({ length: 3 }, (_, i) => task(`t${i}`, {})),
    });
    expect(p.achievements.find((a) => a.id === 'tasks-100')).toMatchObject({
      done: false,
      progress: [3, 100],
    });
  });
});
