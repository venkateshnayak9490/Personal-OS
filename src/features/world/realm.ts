import { addDays, format, parseISO } from 'date-fns';
import { isClosed, isOverdue } from '@/core/domain/tasks';
import type { TreeNode } from '@/core/domain/tree';
import type { LocalDate, SectionNode, Task } from '@/core/domain/types';

/**
 * The world map's model (RPG world, stage R3): your sections laid out as an island.
 * - Your first four main sections are the four regions, in your order.
 * - Each region's sections (one level down) are its buildings, on that region's plots.
 * - A building's type comes from the section's tool (module), else from its name, else a plain house.
 * - Every state comes from real, open tasks. Nothing is stored, so it can't drift from your data.
 */

export const REGION_SLOTS = ['acad', 'high', 'hearth', 'market'] as const;
export type RegionSlot = (typeof REGION_SLOTS)[number];

/** Plots per region (see island.ts). Sections past these are listed under the region instead. */
export const PLOTS: Record<RegionSlot, number> = { acad: 6, high: 4, hearth: 6, market: 5 };

export type BuildingType =
  | 'lab'
  | 'scriptorium'
  | 'lecture'
  | 'council'
  | 'workshop'
  | 'training'
  | 'healer'
  | 'tower'
  | 'cottage'
  | 'pavilion'
  | 'theatre'
  | 'watch'
  | 'airship'
  | 'market'
  | 'counting'
  | 'archive'
  | 'house';

export const BUILDING_NAMES: Record<BuildingType, string> = {
  lab: 'Laboratory',
  scriptorium: 'Scriptorium',
  lecture: 'Lecture Hall',
  council: 'Council Chamber',
  workshop: 'Workshop',
  training: 'Training Grounds',
  healer: "Healer's Sanctuary",
  tower: 'Tower of Knowledge',
  cottage: 'Cottage',
  pavilion: 'Rose Pavilion',
  theatre: 'Theatre',
  watch: 'Watchtower',
  airship: 'Airship Dock',
  market: 'Market Stalls',
  counting: 'Counting House',
  archive: 'Archive',
  house: 'Hall',
};

const BY_MODULE: Record<string, BuildingType> = {
  research: 'lab',
  thesis: 'scriptorium',
  coursework: 'lecture',
  subjects: 'lecture',
  assignments: 'lecture',
  meetings: 'council',
  clients: 'council',
  ideas: 'workshop',
  projects: 'workshop',
  exams: 'tower',
  mock_tests: 'tower',
  learning: 'tower',
  reports: 'archive',
  fitness: 'training',
  health: 'healer',
  entertainment: 'theatre',
  places: 'watch',
  trips: 'airship',
  dates: 'pavilion',
  shopping: 'market',
  finance: 'counting',
  invoices: 'counting',
};

const BY_NAME: [RegExp, BuildingType][] = [
  [/document|paper|record|archive/i, 'archive'],
  [/house|home|chore/i, 'cottage'],
  [/money|expense|budget|financ/i, 'counting'],
  [/gym|fitness|workout|sport/i, 'training'],
  [/health|sleep|medic/i, 'healer'],
  [/read|learn|study|course|class/i, 'tower'],
  [/travel|trip/i, 'airship'],
  [/shop|grocer/i, 'market'],
  [/movie|film|series|music|game/i, 'theatre'],
];

export function buildingFor(node: SectionNode): BuildingType {
  const set = (node.config.world as { building?: BuildingType } | undefined)?.building;
  if (set && set in BUILDING_NAMES) return set;
  if (node.moduleKey && BY_MODULE[node.moduleKey]) return BY_MODULE[node.moduleKey]!;
  return BY_NAME.find(([re]) => re.test(node.title))?.[1] ?? 'house';
}

export interface PlaceState {
  /** Open tasks due today (not yet overdue). */
  dueToday: number;
  overdue: number;
  /** Earliest open deadline in the next three days. */
  deadline?: LocalDate;
  /** Tasks you pressed Start on (status in progress). */
  inProgress: number;
}

const quiet = (): PlaceState => ({ dueToday: 0, overdue: 0, inProgress: 0 });

export interface Building {
  node: SectionNode;
  type: BuildingType;
  /** Index into the region's plots. */
  plot: number;
  state: PlaceState;
}

export interface Region {
  slot: RegionSlot;
  node: SectionNode;
  buildings: Building[];
  /** Sections without a plot (more than the region holds). */
  overflow: SectionNode[];
  /** Everything in the region, the main section's own tasks included. */
  state: PlaceState;
}

export interface Realm {
  regions: Region[];
  /** Main sections past the fourth: not on the map yet, listed beside it. */
  beyond: SectionNode[];
}

/** The sections that get a building, in map order: the 1-9 keys travel to the first nine. */
export function hotbarOf(tree: TreeNode[]): SectionNode[] {
  return tree
    .slice(0, REGION_SLOTS.length)
    .flatMap((t, r) => t.children.slice(0, PLOTS[REGION_SLOTS[r]!]).map((c) => c.node))
    .slice(0, 9);
}

export function buildRealm(
  tree: TreeNode[],
  tasks: Task[],
  now: number,
  today: LocalDate,
  tz?: string,
): Realm {
  const soon = format(addDays(parseISO(today), 3), 'yyyy-MM-dd');
  // Where each section's tasks count: its building (one level down) and its region.
  const owner = new Map<string, { region: Region; building?: Building }>();
  const regions: Region[] = tree.slice(0, REGION_SLOTS.length).map((t, r) => {
    const slot = REGION_SLOTS[r]!;
    const region: Region = { slot, node: t.node, buildings: [], overflow: [], state: quiet() };
    const mark = (n: TreeNode, building?: Building) => {
      owner.set(n.node.id, { region, building });
      n.children.forEach((c) => mark(c, building));
    };
    owner.set(t.node.id, { region });
    t.children.forEach((c, i) => {
      if (i >= PLOTS[slot]) {
        region.overflow.push(c.node);
        return mark(c);
      }
      const b: Building = { node: c.node, type: buildingFor(c.node), plot: i, state: quiet() };
      region.buildings.push(b);
      mark(c, b);
    });
    return region;
  });

  for (const task of tasks) {
    if (isClosed(task.status) || task.parentTaskId || task.deletedAt || !task.nodeId) continue;
    const at = owner.get(task.nodeId);
    if (!at) continue;
    for (const s of [at.region.state, at.building?.state]) {
      if (!s) continue;
      const late = isOverdue(task, now, tz);
      if (late) s.overdue++;
      else if (task.dueDate === today) s.dueToday++;
      if (task.status === 'in_progress') s.inProgress++;
      if (!late && task.kind === 'deadline' && task.dueDate && task.dueDate <= soon)
        s.deadline = !s.deadline || task.dueDate < s.deadline ? task.dueDate : s.deadline;
    }
  }

  return {
    regions,
    beyond: tree.slice(REGION_SLOTS.length).map((t) => t.node),
  };
}

/** The state in words, for labels and screen readers ("2 due today, 1 overdue"). */
export function describeState(s: PlaceState, deadlineLabel?: string): string[] {
  const out: string[] = [];
  if (s.overdue) out.push(`${s.overdue} overdue`);
  if (s.dueToday) out.push(`${s.dueToday} due today`);
  if (s.deadline && deadlineLabel) out.push(`deadline ${deadlineLabel}`);
  if (s.inProgress) out.push(`${s.inProgress} in progress`);
  return out;
}

/**
 * Where a section is on the map, from its path (main section first): its region, and the building it is
 * or sits inside. `here` is true when the section is that place itself, not a room deeper inside it.
 */
export function placeOf(
  realm: Realm,
  path: SectionNode[],
): { region: Region; building?: Building; here: boolean } | undefined {
  const region = realm.regions.find((r) => r.node.id === path[0]?.id);
  if (!region) return undefined;
  const building = region.buildings.find((b) => b.node.id === path[1]?.id);
  return { region, building, here: path.length === (building ? 2 : 1) };
}
