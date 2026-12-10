import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { useNodeTree } from '@/features/structure/use-tree';
import { VIEW, type Painting } from './island';
import { IslandPicture } from './IslandPicture';
import { BUILDING_NAMES, describeState, placeOf, type PlaceState, type Region } from './realm';
import { BANNER_AT, LANDMARK_PLACES, REGION_NAMES, useIsland, type LandmarkId } from './use-island';

/** The banner's narrowest shape (width / height: 2/1 on phones, 12/5 wider) and its zoom into the island. */
const MIN_ASPECT = 2;
export const ZOOM = { building: 2.4, region: 1.5 };
/** Anchors sit just above a roof; the building's middle is a little lower. */
export const ROOF_TO_MIDDLE = 26;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The island zoomed into a point, which sits a little above the banner's middle (the caption is below).
 * Clamped for the narrowest shape, so the painting always covers the banner.
 */
export function cropStyle([x, y]: [number, number], zoom: number) {
  const tall = (zoom * MIN_ASPECT * VIEW.h) / VIEW.w; // the image's height in banner heights
  const fx = clamp((x - VIEW.x) / VIEW.w, 0.5 / zoom, 1 - 0.5 / zoom);
  const fy = clamp((y - VIEW.y) / VIEW.h, 0.45 / tall, 1 - 0.55 / tall);
  return { width: `${zoom * 100}%`, transform: `translate(${-fx * 100}%, ${-fy * 100}%)` };
}

/** The middle of a region's buildings, else its banner spot. */
export function regionCentre(region: Region, painting: Painting): [number, number] {
  const spots = region.buildings.map((b) => painting.anchors[b.node.id]).filter((p) => !!p);
  return spots.length
    ? [spots.reduce((s, p) => s + p[0], 0) / spots.length, spots.reduce((s, p) => s + p[1], 0) / spots.length]
    : BANNER_AT[region.slot];
}

/**
 * A location's banner (RPG world, stage R4): the island zoomed into where you are, its world name, and a
 * noticeboard of what's waiting there, from real open tasks only. Entering from the map zooms in (the
 * shared `world` view transition); Esc or "World map" zooms back out.
 */
export function LocationBanner(props: { nodeId: string } | { landmark: LandmarkId }) {
  const island = useIsland();
  const tree = useNodeTree();
  if (!island || !tree) return null;
  const { realm, painting, src } = island;

  let name: string;
  let sub: string | undefined;
  let at: [number, number] | undefined;
  let zoom = ZOOM.building;
  let notices: string[] | undefined;
  if ('landmark' in props) {
    const l = LANDMARK_PLACES.find((p) => p.id === props.landmark)!;
    name = l.name;
    sub = 'Centre of the island';
    at = painting.anchors[l.id];
  } else {
    const place = placeOf(realm, tree.path(props.nodeId));
    if (!place) return null; // a section past the map's regions: no place to show
    const { region, building, here } = place;
    if (building) {
      name = BUILDING_NAMES[building.type];
      sub = REGION_NAMES[region.slot];
      at = painting.anchors[building.node.id];
    } else {
      name = REGION_NAMES[region.slot];
      zoom = ZOOM.region;
      at = regionCentre(region, painting);
    }
    // The noticeboard belongs to the place itself, not to a room deeper inside it.
    if (here) notices = noticesFor(building?.state ?? region.state);
  }
  if (!at) return null;

  return (
    <figure className="relative -mx-4 mb-5 aspect-[2/1] overflow-hidden [view-transition-name:world] md:mx-0 md:aspect-[12/5] md:rounded-3xl md:shadow-lg">
      <IslandPicture
        painting={painting}
        src={src}
        className="absolute top-[45%] left-1/2 max-w-none"
        style={cropStyle([at[0], at[1] + ROOF_TO_MIDDLE], zoom)}
      />
      <Link
        to="/home"
        viewTransition
        className="bg-shell/85 hover:bg-shell text-shell-strong absolute top-3 left-3 flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium shadow-md"
      >
        World map
        <kbd className="rounded-sm border border-white/40 px-1 font-sans text-[10.5px] max-md:hidden">
          Esc
        </kbd>
      </Link>
      <figcaption className="from-shell/85 absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 bg-gradient-to-t to-transparent px-4 pt-10 pb-3">
        <span className="text-shell-strong">
          <span className="font-display block text-[22px] leading-7 font-semibold tracking-wide">{name}</span>
          {sub && <span className="text-shell-fg block text-[12.5px] leading-4">{sub}</span>}
        </span>
        {notices && (
          <ul aria-label="Noticeboard" className="flex flex-wrap justify-end gap-1.5">
            {(notices.length ? notices : ['Nothing waiting here']).map((n) => (
              <li
                key={n}
                className="border-line bg-surface-3/95 text-fg rounded-lg border px-2 py-0.5 text-[12.5px] leading-5 font-medium shadow-sm"
              >
                {n}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}

const noticesFor = (s: PlaceState) =>
  describeState(s, s.deadline && format(parseISO(s.deadline), 'EEE')).map(
    (w) => w.charAt(0).toUpperCase() + w.slice(1),
  );
