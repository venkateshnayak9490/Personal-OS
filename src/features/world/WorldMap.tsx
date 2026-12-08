import { format, parseISO } from 'date-fns';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { GAME_MENUS, keyFor } from '@/app/menus';
import { nodePath } from '@/app/nav';
import { resolveTheme, useThemeStore } from '@/app/theme';
import { useUIStore } from '@/app/ui-store';
import { useNow } from '@/app/use-now';
import { BlockHeader } from '@/components/ui';
import { useAllTasks, useProfile } from '@/core/hooks';
import { compareTasks, isClosed, isOverdue, toLocalDate } from '@/core/domain/tasks';
import { useNodeTree } from '@/features/structure/use-tree';
import { TaskList } from '@/features/tasks/TaskList';
import { cn } from '@/lib/cn';
import { paintIsland, VIEW, type Placed } from './island';
import {
  BUILDING_NAMES,
  buildRealm,
  describeState,
  hotbarOf,
  type PlaceState,
  type RegionSlot,
} from './realm';

const REGION_NAMES: Record<RegionSlot, string> = {
  acad: 'Academy Quarter',
  high: 'The Highlands',
  hearth: 'Hearthvale',
  market: 'Market Town',
};
/** Where each region's banner sits, in SVG units (outside its buildings). */
const BANNER_AT: Record<RegionSlot, [number, number]> = {
  acad: [185, 250],
  high: [820, 150],
  hearth: [250, 610],
  market: [845, 430],
};
const LANDMARKS: { id: string; name: string; plain: string; to: string }[] = [
  { id: 'citadel', name: 'Citadel', plain: 'Goals', to: '/goals' },
  { id: 'observatory', name: 'Observatory', plain: 'Reviews', to: '/reviews' },
  { id: 'shrine', name: 'Shrine of Vows', plain: 'Habits', to: '/habits' },
  { id: 'treasury', name: 'Treasury', plain: 'Vault', to: '/vault' },
];

const pos = ([x, y]: [number, number]) => ({
  left: `${((x - VIEW.x) / VIEW.w) * 100}%`,
  top: `${((y - VIEW.y) / VIEW.h) * 100}%`,
});
const dayLabel = (d: string) => format(parseISO(d), 'EEE');

/** A state as short marks with words: the seal for overdue, the lantern for today. Never colour alone. */
function StateMarks({ s, className }: { s: PlaceState; className?: string }) {
  if (!s.overdue && !s.dueToday && !s.deadline && !s.inProgress) return null;
  return (
    <span className={cn('flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-4', className)}>
      {!!s.overdue && <span className="text-danger font-semibold">{s.overdue} overdue</span>}
      {!!s.dueToday && <span>{s.dueToday} today</span>}
      {s.deadline && <span className="text-danger">due {dayLabel(s.deadline)}</span>}
      {!!s.inProgress && <span className="text-muted">{s.inProgress} under way</span>}
    </span>
  );
}

interface LabelSpec {
  id: string;
  at: [number, number];
  to: string;
  name: string;
  plain: string;
  state?: PlaceState;
}

/** Rough label size in px (13px title, an 11.5px marks line when there is something to say). */
const labelSize = (l: LabelSpec) => {
  const marks = l.state ? describeState(l.state, 'Mon').join('  ') : '';
  return { w: Math.max(l.plain.length * 7, marks.length * 5.6) + 20, h: marks ? 36 : 24 };
};

/**
 * Where each label goes, in px: centred above its building, nudged up when it would cover a label in
 * front of it (front buildings keep their spot).
 */
function layoutLabels(labels: LabelSpec[], scale: number) {
  const placed: { id: string; x: number; y: number; w: number; h: number }[] = [];
  for (const l of [...labels].sort((a, b) => b.at[1] - a.at[1])) {
    const { w, h } = labelSize(l);
    const x = (l.at[0] - VIEW.x) * scale;
    let y = (l.at[1] - VIEW.y) * scale - 4; // the label's bottom edge
    for (let k = 0; k < 12; k++) {
      const hit = placed.find(
        (p) => Math.abs(p.x - x) < (p.w + w) / 2 + 2 && y > p.y - p.h - 2 && y - h < p.y + 2,
      );
      if (!hit) break;
      y = hit.y - hit.h - 3;
    }
    placed.push({ id: l.id, x, y, w, h });
  }
  return new Map(placed.map((p) => [p.id, p]));
}

/** A building's label on the map: your section's name and what's waiting there; its world name on hover. */
function PlaceLabel({ spec, x, y }: { spec: LabelSpec; x: number; y: number }) {
  const { to, name, plain, state } = spec;
  const words = state ? describeState(state, state.deadline && dayLabel(state.deadline)) : [];
  return (
    <Link
      to={to}
      style={{ left: x, top: y }}
      aria-label={[`${plain}, ${name}`, ...words].join(', ')}
      className="group border-line bg-surface-3/95 text-fg hover:border-line-strong absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center rounded-lg border px-2 py-0.5 text-center whitespace-nowrap shadow-sm hover:z-20 focus-visible:z-20"
    >
      <span className="font-display text-muted hidden text-[11px] leading-4 group-hover:block group-focus-visible:block">
        {name}
      </span>
      <span className="text-[13px] leading-5 font-semibold">{plain}</span>
      {state && <StateMarks s={state} className="justify-center" />}
    </Link>
  );
}

/**
 * Home's world map: your sections as a floating island (RPG world, stage R3). Buildings show what's
 * waiting from real tasks only: lanterns lit for today, a red banner for a deadline within three days,
 * smoke for work under way; overdue and counts are written on each label.
 */
export function WorldMap() {
  const tree = useNodeTree();
  const tasks = useAllTasks();
  const profile = useProfile();
  const now = useNow();
  const theme = useThemeStore((s) => s.theme);
  const night = resolveTheme(theme) === 'dark';
  const today = toLocalDate(now);
  const tz = profile?.timezone;

  const realm = useMemo(
    () => (tree && tasks ? buildRealm(tree.visibleTree, tasks, now, today, tz) : undefined),
    [tree, tasks, now, today, tz],
  );
  const placed: Placed[] = useMemo(
    () =>
      realm?.regions.flatMap((r) =>
        r.buildings.map((b) => ({
          id: b.node.id,
          slot: r.slot,
          plot: b.plot,
          type: b.type,
          lit: b.state.dueToday > 0 || b.state.inProgress > 0,
          smoke: b.state.inProgress > 0,
          banner: !!b.state.deadline,
        })),
      ) ?? [],
    [realm],
  );
  const key = JSON.stringify(placed);
  // Repainted only when a building or its lights change, not on every clock tick.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const painting = useMemo(() => paintIsland(placed, night), [key, night]);

  // The painting as an image: the browser rasterises it once instead of repainting a thousand shapes.
  const src = useMemo(
    () =>
      typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(new Blob([painting.svg], { type: 'image/svg+xml' }))
        : `data:image/svg+xml,${encodeURIComponent(painting.svg)}`,
    [painting],
  );
  useEffect(
    () => () => {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    },
    [src],
  );

  // The painting's rendered width: labels are laid out in px so they never pile up.
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [realm !== undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  const labels: LabelSpec[] = useMemo(
    () =>
      [
        ...(realm?.regions.flatMap((r) =>
          r.buildings.map((b) => ({
            id: b.node.id,
            at: painting.anchors[b.node.id]!,
            to: nodePath(b.node.id),
            name: BUILDING_NAMES[b.type],
            plain: b.node.title,
            state: b.state,
          })),
        ) ?? []),
        ...LANDMARKS.map((l) => ({
          id: l.id,
          at: painting.anchors[l.id]!,
          to: l.to,
          name: l.name,
          plain: l.plain,
        })),
      ].filter((l) => l.at),
    [realm, painting],
  );
  const spots = useMemo(() => layoutLabels(labels, width / VIEW.w), [labels, width]);

  if (!realm) return <div aria-busy="true" className="aspect-[1060/760] rounded-3xl" />;

  return (
    <section aria-labelledby="world-heading" className="mb-8">
      <h2 id="world-heading" className="sr-only">
        World map
      </h2>
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-5">
        <div ref={frame} className="relative -mx-4 overflow-hidden md:mx-0 md:rounded-3xl md:shadow-lg">
          <img
            alt=""
            src={src}
            width={VIEW.w}
            height={VIEW.h}
            decoding="async"
            className="block h-auto w-full select-none"
            draggable={false}
          />
          {/* Labels are links over the painting; phones get the list below instead. */}
          <div className="max-md:hidden">
            {realm.regions.map((r) => (
              <Link
                key={r.node.id}
                to={nodePath(r.node.id)}
                style={pos(BANNER_AT[r.slot])}
                aria-label={[`${r.node.title}, ${REGION_NAMES[r.slot]}`, ...describeState(r.state)].join(
                  ', ',
                )}
                className="bg-shell/90 hover:bg-shell absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-center whitespace-nowrap text-white shadow-md"
              >
                <span className="font-display block text-[14px] leading-5 font-semibold">
                  {REGION_NAMES[r.slot]}
                </span>
                <span className="text-shell-fg block text-[11.5px] leading-4">{r.node.title}</span>
              </Link>
            ))}
            {width > 0 &&
              labels.map((l) => {
                const p = spots.get(l.id)!;
                return <PlaceLabel key={l.id} spec={l} x={p.x} y={p.y} />;
              })}
          </div>
        </div>
        <QuestTracker />
      </div>
      <ActionBar />
      <PlaceList realm={realm} />
    </section>
  );
}

/** The next three quests for today, tickable right here. */
function QuestTracker() {
  const tasks = useAllTasks();
  const profile = useProfile();
  const now = useNow();
  const keyMap = useUIStore((s) => s.keyMap);
  const today = toLocalDate(now);
  const next = useMemo(
    () =>
      (tasks ?? [])
        .filter(
          (t) =>
            !t.parentTaskId &&
            !isClosed(t.status) &&
            (t.status === 'in_progress' ||
              (!!t.dueDate && t.dueDate <= today) ||
              isOverdue(t, now, profile?.timezone)),
        )
        .sort((a, b) => compareTasks(a, b, now))
        .slice(0, 3),
    [tasks, today, now, profile?.timezone],
  );
  const scroll = GAME_MENUS.find((m) => m.id === 'scroll')!;
  return (
    <aside aria-labelledby="tracker-heading" className="mt-6 xl:mt-0">
      <BlockHeader
        id="tracker-heading"
        title="Quest tracker"
        action={
          <Link to={{ search: '?menu=scroll' }} state={{ menu: true }} className="hover:text-fg">
            Quest Scroll
            <kbd className="border-line-strong ml-1.5 rounded-sm border px-1 font-sans text-[10.5px] max-md:hidden">
              {keyFor(scroll, keyMap).toUpperCase()}
            </kbd>
          </Link>
        }
      />
      <TaskList tasks={next} hideFilters showSection emptyText="Nothing due today." />
    </aside>
  );
}

/** Every menu one click away, with its key, and the numbered hotbar of your buildings (desktop). */
function ActionBar() {
  const tree = useNodeTree();
  const keyMap = useUIStore((s) => s.keyMap);
  const hotbar = tree ? hotbarOf(tree.visibleTree) : [];
  return (
    <nav aria-label="Action bar" className="mt-5 flex flex-wrap items-center gap-x-1.5 gap-y-2 max-md:hidden">
      {GAME_MENUS.filter((m) => !m.place).map((m) => (
        <Link
          key={m.id}
          to={{ search: `?menu=${m.id}` }}
          state={{ menu: true }}
          className="border-line bg-surface hover:border-line-strong flex h-9 items-center gap-2 rounded-lg border px-2.5 text-[13px] font-medium"
        >
          {m.title}
          <kbd className="text-muted border-line-strong rounded-sm border px-1 font-sans text-[10.5px]">
            {keyFor(m, keyMap).toUpperCase()}
          </kbd>
        </Link>
      ))}
      {hotbar.length > 0 && <span aria-hidden className="bg-line-strong mx-2 h-6 w-px" />}
      {hotbar.map((n, i) => (
        <Link
          key={n.id}
          to={nodePath(n.id)}
          title={`Press ${i + 1} to travel here`}
          className="hover:bg-surface-2 flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px]"
        >
          <kbd className="text-muted border-line-strong rounded-sm border px-1 font-sans text-[10.5px]">
            {i + 1}
          </kbd>
          <span className="max-w-28 truncate">{n.title}</span>
        </Link>
      ))}
    </nav>
  );
}

/** The map as a list: how phones reach the buildings, and where sections past the map's plots live. */
function PlaceList({ realm }: { realm: NonNullable<ReturnType<typeof buildRealm>> }) {
  const extra = realm.regions.some((r) => r.overflow.length) || realm.beyond.length > 0;
  return (
    <div className={cn('mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2', !extra && 'md:hidden')}>
      {realm.regions.map((r) => {
        const rows = [
          ...r.buildings.map((b) => ({
            node: b.node,
            name: BUILDING_NAMES[b.type],
            state: b.state as PlaceState | undefined,
          })),
          ...r.overflow.map((node) => ({ node, name: 'Beyond the plots', state: undefined })),
        ];
        return (
          <div key={r.node.id} className={cn(!r.overflow.length && 'md:hidden')}>
            <Link
              to={nodePath(r.node.id)}
              className="border-line-strong mb-1 flex items-baseline gap-2 border-b pb-1"
            >
              <span className="title-block">{r.node.title}</span>
              <span className="font-display text-meta text-muted">{REGION_NAMES[r.slot]}</span>
            </Link>
            <ul className="divide-line divide-y">
              {rows.map(({ node, name, state }) => (
                <li key={node.id}>
                  <Link
                    to={nodePath(node.id)}
                    aria-label={[
                      `${node.title}, ${name}`,
                      ...(state ? describeState(state, state.deadline && dayLabel(state.deadline)) : []),
                    ].join(', ')}
                    className="hover:bg-surface-2/60 flex min-h-11 items-center gap-3 py-1.5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{node.title}</span>
                      <span className="font-display text-meta text-muted block">{name}</span>
                    </span>
                    {state && <StateMarks s={state} className="justify-end text-right" />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {realm.beyond.length > 0 && (
        <div>
          <p className="border-line-strong title-block mb-1 border-b pb-1">Beyond the map</p>
          <ul className="divide-line divide-y">
            {realm.beyond.map((n) => (
              <li key={n.id}>
                <Link
                  to={nodePath(n.id)}
                  className="hover:bg-surface-2/60 flex min-h-11 items-center py-1.5 font-medium"
                >
                  {n.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
