import { useMemo } from 'react';
import { useNow } from '@/app/use-now';
import { useAllTasks, useProfile } from '@/core/hooks';
import { toLocalDate } from '@/core/domain/tasks';
import { DEFAULT_PLAN, planOf } from '@/core/domain/health';
import { useNodeTree } from '@/features/structure/use-tree';
import { paintIsland, type Painting, type Placed } from './island';
import { buildRealm, type Realm, type RegionSlot } from './realm';

export const REGION_NAMES: Record<RegionSlot, string> = {
  acad: 'Academy Quarter',
  high: 'The Highlands',
  hearth: 'Hearthvale',
  market: 'Market Town',
};

/** Where each region's banner sits, in SVG units (outside its buildings). */
export const BANNER_AT: Record<RegionSlot, [number, number]> = {
  acad: [185, 250],
  high: [820, 150],
  hearth: [250, 610],
  market: [845, 430],
};

export const LANDMARK_PLACES = [
  { id: 'citadel', name: 'Citadel', plain: 'Goals', to: '/goals' },
  { id: 'observatory', name: 'Observatory', plain: 'Reviews', to: '/reviews' },
  { id: 'shrine', name: 'Shrine of Vows', plain: 'Habits', to: '/habits' },
  { id: 'treasury', name: 'Treasury', plain: 'Vault', to: '/vault' },
] as const;
export type LandmarkId = (typeof LANDMARK_PLACES)[number]['id'];

const minutesOf = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Night on the island: from three hours before your bedtime until you wake (your Health plan's times).
 * Works across midnight, e.g. bed at 01:00 means night from 22:00.
 */
export function islandNight(now: Date, wake: string, bed: string): boolean {
  const m = now.getHours() * 60 + now.getMinutes();
  const dayStart = minutesOf(wake);
  const dark = (minutesOf(bed) - 180 + 1440) % 1440;
  if (dayStart === dark) return false;
  const inDay = dayStart < dark ? m >= dayStart && m < dark : m >= dayStart || m < dark;
  return !inDay;
}

// One image URL for the whole app: the map and a location's banner show the same, already decoded,
// picture, so entering a place never waits for a repaint.
let shown: { svg: string; url: string } | undefined;
function imageOf(svg: string): string {
  if (shown?.svg === svg) return shown.url;
  if (shown?.url.startsWith('blob:')) URL.revokeObjectURL(shown.url);
  const url =
    typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      : `data:image/svg+xml,${encodeURIComponent(svg)}`;
  shown = { svg, url };
  return url;
}

/** Your sections as the island: the realm (places and their states) and its painting. */
export function useIsland(): { realm: Realm; painting: Painting; src: string } | undefined {
  const tree = useNodeTree();
  const tasks = useAllTasks();
  const profile = useProfile();
  const now = useNow();
  const today = toLocalDate(now);
  const tz = profile?.timezone;
  const plan = planOf(profile?.settings) ?? DEFAULT_PLAN;
  const night = islandNight(new Date(now), plan.wake, plan.bed);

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
  const src = useMemo(() => imageOf(painting.svg), [painting]);
  return realm && { realm, painting, src };
}
