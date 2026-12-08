import { addDays, format, parseISO, startOfISOWeek } from 'date-fns';
import type {
  FocusSession,
  Habit,
  HabitLog,
  JournalEntry,
  Review,
  SectionNode,
  Task,
  ThesisChapter,
  WorkoutSession,
  WritingLog,
} from './types';

/**
 * Progression (RPG world, stage R6), honestly: experience comes only from things that really happened,
 * and every number here is calculated from your records on demand. Nothing is stored, so Undo, Restore
 * and sync can never leave experience behind, and nothing can be farmed.
 */

/** What each real thing is worth. Shown to you as is, on the Character sheet. */
export const XP = {
  task: 10, // a completed task (subtasks count through their task; skipped and cancelled give nothing)
  habitDay: 5, // a habit day checked in as done
  focusPer5Min: 1, // focus time, per full 5 minutes
  workout: 15, // a workout you ended
  writingPer100Words: 1, // thesis words added, per full 100
  review: 20, // a review written
  journalDay: 5, // a journal day written
} as const;

export const ATTRIBUTES = ['strength', 'vitality', 'intellect', 'wisdom', 'focus', 'bonds'] as const;
export type Attribute = (typeof ATTRIBUTES)[number];

export const ATTRIBUTE_INFO: Record<Attribute, { name: string; from: string }> = {
  strength: { name: 'Strength', from: 'Workouts, and Gym & Fitness' },
  vitality: { name: 'Vitality', from: 'Health: sleep, meals, routines' },
  intellect: { name: 'Intellect', from: 'Research, thesis, courses, learning' },
  wisdom: { name: 'Wisdom', from: 'Reviews and journal days' },
  focus: { name: 'Focus', from: 'Focus time' },
  bonds: { name: 'Bonds', from: 'Dates, occasions and people' },
};

/** Which attribute a section's module feeds (everything else counts toward your level only). */
const MODULE_ATTRIBUTE: Record<string, Attribute> = {
  fitness: 'strength',
  health: 'vitality',
  research: 'intellect',
  thesis: 'intellect',
  coursework: 'intellect',
  subjects: 'intellect',
  assignments: 'intellect',
  learning: 'intellect',
  exams: 'intellect',
  mock_tests: 'intellect',
  dates: 'bonds',
};

export interface Level {
  level: number;
  xp: number;
  /** Experience gained inside this level, and what the next level needs. */
  into: number;
  need: number;
}

/** Level n starts at step·n(n−1)/2 experience: 0, 100, 300, 600, 1000… for the realm. */
export function levelOf(xp: number, step = 100): Level {
  let level = 1;
  while ((step * (level + 1) * level) / 2 <= xp) level++;
  const start = (step * level * (level - 1)) / 2;
  return { level, xp, into: xp - start, need: step * level };
}

export interface ProgressInput {
  nodes: SectionNode[];
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  focus: FocusSession[];
  workouts: WorkoutSession[];
  writing: WritingLog[];
  reviews: Review[];
  journal: JournalEntry[];
  chapters: ThesisChapter[];
}

export const SKILL_RANKS = [
  { name: 'Novice', at: 1 },
  { name: 'Apprentice', at: 7 },
  { name: 'Adept', at: 30 },
  { name: 'Expert', at: 100 },
  { name: 'Master', at: 365 },
] as const;

export interface Skill {
  habit: Habit;
  /** Days checked in as done. */
  days: number;
  rank?: (typeof SKILL_RANKS)[number]['name'];
  /** Days the next rank needs, if there is one. */
  next?: number;
}

export interface Achievement {
  id: string;
  title: string;
  how: string;
  done: boolean;
  /** How far along, when it can be counted. */
  progress?: [number, number];
}

export interface RealmProgress {
  realm: Level;
  attributes: Record<Attribute, Level>;
  /** Experience per main section (region), by its id. */
  regions: Map<string, Level>;
  skills: Skill[];
  achievements: Achievement[];
}

const live = <T extends { deletedAt?: number }>(rows: T[]) => rows.filter((r) => !r.deletedAt);

export function computeProgress(input: ProgressInput): RealmProgress {
  const nodes = new Map(live(input.nodes).map((n) => [n.id, n]));
  // A section's main section (region) and the attribute its nearest module feeds.
  const placeOf = (nodeId?: string) => {
    let attribute: Attribute | undefined;
    let n = nodeId ? nodes.get(nodeId) : undefined;
    let root: SectionNode | undefined;
    for (let hops = 0; n && hops < 32; hops++) {
      attribute ??= n.moduleKey ? MODULE_ATTRIBUTE[n.moduleKey] : undefined;
      root = n;
      n = n.parentId ? nodes.get(n.parentId) : undefined;
    }
    return { region: root?.id, attribute };
  };

  let total = 0;
  const attr: Record<Attribute, number> = {
    strength: 0,
    vitality: 0,
    intellect: 0,
    wisdom: 0,
    focus: 0,
    bonds: 0,
  };
  const region = new Map<string, number>();
  const earn = (xp: number, nodeId?: string, also?: Attribute) => {
    if (xp <= 0) return;
    total += xp;
    const at = placeOf(nodeId);
    if (at.region) region.set(at.region, (region.get(at.region) ?? 0) + xp);
    if (at.attribute) attr[at.attribute] += xp;
    if (also && also !== at.attribute) attr[also] += xp;
  };

  const done = live(input.tasks).filter((t) => t.status === 'completed' && !t.parentTaskId);
  for (const t of done) earn(XP.task, t.nodeId);

  const habits = new Map(live(input.habits).map((h) => [h.id, h]));
  const doneDays = new Map<string, number>();
  for (const l of live(input.habitLogs)) {
    const h = habits.get(l.habitId);
    if (l.status !== 'done' || !h) continue;
    doneDays.set(h.id, (doneDays.get(h.id) ?? 0) + 1);
    earn(XP.habitDay, h.nodeId);
  }

  let focusMin = 0;
  for (const f of live(input.focus)) {
    focusMin += f.minutes;
    earn(Math.floor(f.minutes / 5) * XP.focusPer5Min, f.nodeId, 'focus');
  }

  const workouts = live(input.workouts).filter((w) => w.endedAt);
  for (const w of workouts) earn(XP.workout, w.nodeId, 'strength');

  for (const w of live(input.writing))
    earn(Math.floor(Math.max(0, w.delta) / 100) * XP.writingPer100Words, undefined, 'intellect');

  const reviews = live(input.reviews);
  for (const _ of reviews) earn(XP.review, undefined, 'wisdom');
  const journal = live(input.journal);
  for (const _ of journal) earn(XP.journalDay, undefined, 'wisdom');

  const skills: Skill[] = [...habits.values()]
    .filter((h) => !h.archivedAt)
    .map((habit) => {
      const days = doneDays.get(habit.id) ?? 0;
      const rank = [...SKILL_RANKS].reverse().find((r) => days >= r.at);
      return { habit, days, rank: rank?.name, next: SKILL_RANKS.find((r) => r.at > days)?.at };
    })
    .sort((a, b) => b.days - a.days);

  // Four weeks in a row with three or more workouts each.
  const perWeek = new Map<string, number>();
  for (const w of workouts) {
    const wk = format(startOfISOWeek(parseISO(w.date)), 'yyyy-MM-dd');
    perWeek.set(wk, (perWeek.get(wk) ?? 0) + 1);
  }
  let bestRun = 0;
  for (const wk of perWeek.keys()) {
    let run = 0;
    for (let d = parseISO(wk); (perWeek.get(format(d, 'yyyy-MM-dd')) ?? 0) >= 3; d = addDays(d, 7)) run++;
    bestRun = Math.max(bestRun, run);
  }
  const weekly = reviews.filter((r) => r.period === 'week').length;
  const drafted = live(input.chapters).filter((c) => c.status === 'revising' || c.status === 'done').length;
  const count = (id: string, title: string, how: string, have: number, of: number): Achievement => ({
    id,
    title,
    how,
    done: have >= of,
    progress: [Math.min(have, of), of],
  });
  const achievements = [
    count('first-chapter', 'First chapter drafted', 'A thesis chapter moved to Revising or Done', drafted, 1),
    count('gym-4', 'Four strong weeks', 'Three or more workouts a week, four weeks running', bestRun, 4),
    count('journal-30', 'Thirty pages', '30 days written in your journal', journal.length, 30),
    count('quests-100', 'A hundred quests', '100 tasks completed', done.length, 100),
    count('focus-10h', 'Ten hours of focus', '600 minutes in focus sessions', Math.floor(focusMin), 600),
    count('reviews-4', 'A month of looking back', 'Four weekly reviews written', weekly, 4),
  ];

  return {
    realm: levelOf(total),
    attributes: Object.fromEntries(ATTRIBUTES.map((a) => [a, levelOf(attr[a], 50)])) as Record<
      Attribute,
      Level
    >,
    regions: new Map([...region].map(([id, xp]) => [id, levelOf(xp, 50)])),
    skills,
    achievements,
  };
}
