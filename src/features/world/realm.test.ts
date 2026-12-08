import { describe, expect, it } from 'vitest';
import { buildTree } from '@/core/domain/tree';
import type { SectionNode, Task } from '@/core/domain/types';
import { buildRealm, buildingFor, hotbarOf, placeOf } from './realm';

const node = (id: string, title: string, parentId?: string, moduleKey?: string, order = id): SectionNode =>
  ({
    id,
    title,
    parentId,
    moduleKey,
    order,
    hidden: false,
    config: {},
    createdAt: 0,
    updatedAt: 0,
  }) as SectionNode;
const task = (id: string, nodeId: string, extra: Partial<Task> = {}): Task =>
  ({
    id,
    title: id,
    nodeId,
    status: 'not_started',
    kind: 'general',
    priority: 3,
    tags: [],
    custom: {},
    order: id,
    createdAt: 0,
    updatedAt: 0,
    ...extra,
  }) as Task;

const nodes = [
  node('a', 'Work'),
  node('a1', 'Research', 'a', 'research'),
  node('a1x', 'Physical AI', 'a1'),
  node('a2', 'Thesis', 'a', 'thesis'),
  node('b', 'Self'),
  node('b1', 'Gym & Fitness', 'b', 'fitness'),
  node('c', 'Personal'),
  node('d', 'Misc'),
  node('d1', 'Documents', 'd'),
  node('e', 'Fifth area'),
];
// Tue 8 Dec 2026, 12:00 UTC.
const now = Date.UTC(2026, 11, 8, 12);
const today = '2026-12-08';

describe('the realm', () => {
  it('finds where a section is: a region, a building, or a room inside a building', () => {
    const tree = buildTree(nodes);
    const realm = buildRealm(tree, [], now, today);
    const at = (...ids: string[]) => {
      const p = placeOf(
        realm,
        ids.map((id) => nodes.find((n) => n.id === id)!),
      );
      return p && [p.region.node.id, p.building?.node.id, p.here];
    };
    expect(at('a')).toEqual(['a', undefined, true]);
    expect(at('a', 'a1')).toEqual(['a', 'a1', true]);
    expect(at('a', 'a1', 'a1x')).toEqual(['a', 'a1', false]);
    expect(at('e')).toBeUndefined();
  });

  it('lays out four regions in your order; the rest wait beside the map', () => {
    const realm = buildRealm(buildTree(nodes), [], now, today);
    expect(realm.regions.map((r) => [r.slot, r.node.title])).toEqual([
      ['acad', 'Work'],
      ['high', 'Self'],
      ['hearth', 'Personal'],
      ['market', 'Misc'],
    ]);
    expect(realm.beyond.map((n) => n.title)).toEqual(['Fifth area']);
    expect(realm.regions[0]!.buildings.map((b) => [b.node.title, b.type, b.plot])).toEqual([
      ['Research', 'lab', 0],
      ['Thesis', 'scriptorium', 1],
    ]);
    expect(hotbarOf(buildTree(nodes)).map((n) => n.title)).toEqual([
      'Research',
      'Thesis',
      'Gym & Fitness',
      'Documents',
    ]);
  });

  it('picks a building by tool, then by name, then a plain hall; your choice wins', () => {
    expect(buildingFor(node('x', 'Documents', 'd'))).toBe('archive');
    expect(buildingFor(node('x', 'Odds and ends', 'd'))).toBe('house');
    expect(
      buildingFor({ ...node('x', 'Research', 'a', 'research'), config: { world: { building: 'tower' } } }),
    ).toBe('tower');
  });

  it('states come only from open tasks, counted on the building and its region', () => {
    const tasks = [
      task('t1', 'a1x', { dueDate: today }), // in a sub-section: counts on Research
      task('t2', 'a1', { dueDate: '2026-12-01' }), // overdue
      task('t3', 'a1', { dueDate: today, status: 'completed' }), // done: nothing
      task('t4', 'a2', { kind: 'deadline', dueDate: '2026-12-10' }),
      task('t5', 'a2', { kind: 'deadline', dueDate: '2026-12-20' }), // too far off
      task('t6', 'a', { status: 'in_progress' }), // on the region itself
      task('t7', 'a1', { dueDate: today, parentTaskId: 't1' }), // subtask: not counted twice
    ];
    const [work] = buildRealm(buildTree(nodes), tasks, now, today).regions;
    const [research, thesis] = work!.buildings;
    expect(research!.state).toEqual({ dueToday: 1, overdue: 1, inProgress: 0 });
    expect(thesis!.state).toEqual({ dueToday: 0, overdue: 0, inProgress: 0, deadline: '2026-12-10' });
    expect(work!.state).toMatchObject({ dueToday: 1, overdue: 1, inProgress: 1, deadline: '2026-12-10' });
  });

  it('sections past a region’s plots are listed, and their tasks still count for the region', () => {
    const many = [node('h', 'High'), ...Array.from({ length: 6 }, (_, i) => node(`h${i}`, `Spot ${i}`, 'h'))];
    const realm = buildRealm(
      buildTree([node('a', 'A'), ...many]),
      [task('t', 'h5', { dueDate: today })],
      now,
      today,
    );
    const high = realm.regions[1]!;
    expect(high.buildings).toHaveLength(4);
    expect(high.overflow.map((n) => n.title)).toEqual(['Spot 4', 'Spot 5']);
    expect(high.state.dueToday).toBe(1);
  });
});
