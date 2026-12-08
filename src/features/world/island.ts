import type { BuildingType, RegionSlot } from './realm';

/**
 * Paints the floating island as an SVG string (direction B, the painted diorama, drawn in code).
 * Terrain is fixed; buildings stand on each region's plots and come from your sections (realm.ts).
 * Only shapes go in here, never your text: titles and states are DOM labels on top (WorldMap.tsx).
 * Ported from docs/proposals/sketches-rpg/diorama.js.
 */

const TW = 48;
const TH = 24;
const L = 11; // elevation step
const N = 22;
const C = 10.5;
const R = 10.2;
const OX = 550;
const OY = 118;
/** The painting's frame, in SVG units. */
export const VIEW = { x: 100, y: 30, w: 830, h: 680 };

type Pt = [number, number];

const hash = (a: number, b: number, s = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453;
  return x - Math.floor(x);
};
const radius = (i: number, j: number) => {
  const a = Math.atan2(j - C, i - C);
  return R + 0.9 * Math.sin(a * 3 + 0.6) + 0.6 * Math.sin(a * 5 + 2.1);
};
const land = (i: number, j: number) =>
  i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i + 0.5 - C, j + 0.5 - C) < radius(i + 0.5, j + 0.5);
const river = (i: number, j: number) => i === 14 && j >= 3 && land(i, j);
const road = (i: number, j: number) =>
  (j === 10 && i >= 4 && i <= 18) ||
  (i === 10 && j >= 5 && j <= 17) ||
  (i + j === 24 && i >= 11 && i <= 17 && j >= 7);
const elev = (i: number, j: number) => (j <= 5 && i >= 5 && i <= 13 ? (j <= 3 ? 2 : 1) : 0);
type Ground = RegionSlot | 'centre';
const groundOf = (i: number, j: number): Ground => {
  if (j <= 6 && i >= 5 && i <= 14) return 'high';
  if (i >= 15) return 'market';
  if (j >= 14) return 'hearth';
  if (i <= 7) return 'acad';
  return 'centre';
};
const GROUND: Record<Ground, number[]> = {
  acad: [196, 190, 172],
  high: [118, 148, 92],
  hearth: [139, 176, 98],
  market: [206, 186, 132],
  centre: [150, 170, 110],
};
const shade = ([r, g, b]: number[], k: number) =>
  `rgb(${Math.round(r! * k)},${Math.round(g! * k)},${Math.round(b! * k)})`;

/** Where each region's buildings stand (tile coordinates of a plot's back corner). */
export const PLOT_AT: Record<RegionSlot, Pt[]> = {
  acad: [
    [2.6, 7.4],
    [4.5, 5.3],
    [4.7, 11.4],
    [2.1, 12.2],
    [6.2, 8.2],
    [2.0, 9.8],
  ],
  high: [
    [8.6, 2.7],
    [11.6, 4.0],
    [6.4, 1.6],
    [12.3, 1.5],
  ],
  hearth: [
    [8.4, 16.0],
    [5.6, 15.2],
    [11.0, 17.0],
    [3.4, 15.6],
    [6.0, 18.5],
    [9.2, 18.7],
  ],
  market: [
    [16.0, 8.4],
    [17.6, 11.0],
    [15.3, 13.0],
    [16.6, 15.0],
    [18.4, 8.6],
  ],
};

const ROOF: Record<Ground, [string, string]> = {
  acad: ['#6576A8', '#4A587F'],
  high: ['#7A9A5E', '#587345'],
  hearth: ['#C9775E', '#97533F'],
  market: ['#D8A64E', '#A87A2E'],
  centre: ['#9478A8', '#6B5282'],
};
const WALL = { lit: '#F1E6CF', shade: '#C7B392', stone: '#CFC6B6', stoneS: '#9E9486' };
const SEAL = '#B4442F';

export interface Placed {
  /** Key for its label anchor (the section id, or a landmark name). */
  id: string;
  slot: RegionSlot;
  plot: number;
  type: BuildingType;
  /** Something due today or under way: lanterns and windows lit. */
  lit: boolean;
  /** A task in progress: smoke. */
  smoke: boolean;
  /** A deadline within three days: a red banner. */
  banner: boolean;
}

export interface Painting {
  /** A whole SVG document, shown as an image: painted once, cheap to scroll and repaint. */
  svg: string;
  /** Label anchors: [x, y] in SVG units, just above each building. */
  anchors: Record<string, Pt>;
}

/** The landmarks in the middle of the island, always there. */
export const LANDMARKS = ['citadel', 'observatory', 'shrine', 'treasury'] as const;

export function paintIsland(placed: Placed[], night: boolean): Painting {
  const P = (i: number, j: number, e = 0): Pt => [OX + (i - j) * (TW / 2), OY + (i + j) * (TH / 2) - e * L];
  const pts = (a: Pt[]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const poly = (a: Pt[], fill: string) =>
    `<polygon points="${pts(a)}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"/>`;
  const out: string[] = [];
  const lights: string[] = [];
  const anchors: Record<string, Pt> = {};
  const glow = (x: number, y: number, r = 7) =>
    lights.push(`<circle cx="${x}" cy="${y}" r="${night ? r * 1.7 : r}" fill="url(#w-win)"/>`);

  // ---------- ground ----------
  const tiles: Pt[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (land(i, j)) tiles.push([i, j]);
  tiles.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [i, j] of tiles) {
    const e = elev(i, j);
    const top: Pt[] = [P(i, j, e), P(i + 1, j, e), P(i + 1, j + 1, e), P(i, j + 1, e)];
    const faces = [
      { nb: [i + 1, j], a: top[1]!, b: top[2]!, soil: '122,80,52', rock: [86, 76, 70], grass: '92,120,66' },
      {
        nb: [i, j + 1],
        a: top[2]!,
        b: top[3]!,
        soil: '158,108,70',
        rock: [112, 100, 92],
        grass: '112,146,80',
      },
    ];
    for (const f of faces) {
      const [ni, nj] = f.nb as [number, number];
      const isLand = land(ni, nj);
      const drop = isLand ? (e - elev(ni, nj)) * L : 70 + 50 * hash(i, j, 3) + e * L;
      if (drop <= 0) continue;
      const dn = (p: Pt, d: number): Pt => [p[0], p[1] + d];
      if (isLand) {
        out.push(
          poly([f.a, f.b, dn(f.b, drop), dn(f.a, drop)], `rgb(${f.rock.map((v) => v + 20).join(',')})`),
        );
        continue;
      }
      out.push(poly([f.a, f.b, dn(f.b, 6), dn(f.a, 6)], `rgb(${f.grass})`));
      out.push(poly([dn(f.a, 6), dn(f.b, 6), dn(f.b, drop * 0.55), dn(f.a, drop * 0.5)], `rgb(${f.soil})`));
      const tip = drop * (0.9 + 0.25 * hash(i, j, 9));
      out.push(
        poly(
          [
            dn(f.a, drop * 0.5),
            dn(f.b, drop * 0.55),
            dn(f.b, drop * 0.85),
            [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2 + tip],
            dn(f.a, drop * 0.8),
          ],
          `rgb(${f.rock.join(',')})`,
        ),
      );
      out.push(
        `<polyline points="${pts([dn(f.a, drop * 0.3), dn(f.b, drop * 0.33)])}" stroke="rgba(0,0,0,.12)" stroke-width="1.2" fill="none"/>`,
      );
    }
    let base = GROUND[groundOf(i, j)];
    if (road(i, j)) base = [214, 192, 148];
    if (river(i, j)) base = [104, 160, 186];
    out.push(poly(top, shade(base, 0.95 + 0.1 * hash(i, j, 1) + (e ? 0.04 : 0))));
    if (river(i, j))
      out.push(
        `<polyline points="${pts([P(i + 0.25, j + 0.3, e), P(i + 0.55, j + 0.45, e)])}" stroke="rgba(255,255,255,.55)" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,
      );
    if (groundOf(i, j) === 'hearth' && hash(i, j, 6) > 0.72) {
      const [x, y] = P(i + 0.5, j + 0.5, e);
      out.push(
        `<circle cx="${x - 4}" cy="${y}" r="1.6" fill="#F0A8B0"/><circle cx="${x + 5}" cy="${y + 2}" r="1.6" fill="#FFF3C4"/>`,
      );
    }
  }
  // The waterfall where the river leaves the island.
  let fall = 0;
  for (let j = 3; j < N; j++) if (river(14, j)) fall = j;
  {
    const a = P(14, fall + 1);
    const b = P(15, fall + 1);
    out.push(
      `<polygon points="${pts([a, b, [b[0] - 2, b[1] + 170], [a[0] + 2, a[1] + 170]])}" fill="url(#w-fall)"/>`,
    );
    out.push(
      `<g class="w-foam" stroke="rgba(255,255,255,.8)" stroke-width="1.4" stroke-linecap="round"><path d="M${a[0] + 8} ${a[1] + 10}v26M${a[0] + 16} ${a[1] + 30}v30M${a[0] + 26} ${a[1] + 14}v22"/></g>`,
    );
  }
  {
    const [x, y] = P(14.5, 10.5);
    out.push(
      `<polygon points="${pts([P(14, 10.15), P(15, 10.15), P(15, 10.85), P(14, 10.85)])}" fill="#A8754A"/><path d="M${x - 24} ${y - 9}l24 12 24-12" stroke="#7A5234" stroke-width="2" fill="none"/>`,
    );
  }

  // ---------- building parts ----------
  const at = (i: number, j: number) => elev(Math.floor(i), Math.floor(j));
  let lit = false; // the building being drawn: windows lit or dark

  function box(
    i: number,
    j: number,
    w: number,
    d: number,
    h: number,
    e: number,
    l = WALL.lit,
    sh = WALL.shade,
  ) {
    const g = [P(i, j, e), P(i + w, j, e), P(i + w, j + d, e), P(i, j + d, e)] as Pt[];
    const up = (p: Pt): Pt => [p[0], p[1] - h];
    return (
      poly([g[1]!, g[2]!, up(g[2]!), up(g[1]!)], sh) +
      poly([g[3]!, g[2]!, up(g[2]!), up(g[3]!)], l) +
      poly(g.map(up), l)
    );
  }
  function windows(i: number, j: number, w: number, d: number, h: number, e: number, n: number) {
    let s = '';
    for (let k = 0; k < n; k++) {
      const [x, y] = P(i + w * ((k + 0.6) / (n + 0.2)), j + d, e);
      const on = lit && hash(i, j, k) > 0.2;
      s += `<polygon points="${pts([
        [x - 3, y - h * 0.62 - 1.5],
        [x + 3, y - h * 0.62 + 1.5],
        [x + 3, y - h * 0.32 + 1.5],
        [x - 3, y - h * 0.32 - 1.5],
      ])}" fill="${on ? (night ? '#FFD27A' : '#F3C46E') : '#5A4A3A'}"/>`;
      if (on) glow(x, y - h * 0.47);
    }
    return s;
  }
  const T = (i: number, j: number, e: number, h: number): Pt => {
    const p = P(i, j, e);
    return [p[0], p[1] - h];
  };
  function gable(
    i: number,
    j: number,
    w: number,
    d: number,
    h: number,
    e: number,
    [rl, rs]: [string, string],
    along: 'i' | 'j',
  ) {
    const rh = Math.min(w, d) * 13 + 6;
    const o = 0.12;
    let s = box(i, j, w, d, h, e);
    if (along === 'i') {
      const r0 = T(i - o, j + d / 2, e, h + rh);
      const r1 = T(i + w + o, j + d / 2, e, h + rh);
      s += poly([T(i - o, j - o, e, h), T(i + w + o, j - o, e, h), r1, r0], rs);
      s += poly([T(i + w, j, e, h), T(i + w, j + d, e, h), [r1[0] - 2, r1[1] + 3]], WALL.shade);
      s += poly([T(i - o, j + d + o, e, h), T(i + w + o, j + d + o, e, h), r1, r0], rl);
      s += `<polyline points="${pts([r0, r1])}" stroke="rgba(255,255,255,.25)" stroke-width="1" fill="none"/>`;
    } else {
      const r0 = T(i + w / 2, j - o, e, h + rh);
      const r1 = T(i + w / 2, j + d + o, e, h + rh);
      s += poly([T(i - o, j - o, e, h), T(i - o, j + d + o, e, h), r1, r0], rl);
      s += poly([T(i + w + o, j - o, e, h), T(i + w + o, j + d + o, e, h), r1, r0], rs);
      s += poly([T(i, j + d, e, h), T(i + w, j + d, e, h), [r1[0], r1[1] + 3]], WALL.lit);
    }
    s += windows(i, j, w, d, h, e, Math.max(1, Math.round(w * 1.6)));
    return { s, top: T(i + w / 2, j + d / 2, e, h)[1] - rh };
  }
  function hip(i: number, j: number, w: number, d: number, h: number, e: number, [rl, rs]: [string, string]) {
    const o = 0.12;
    const ap = T(i + w / 2, j + d / 2, e, h + Math.min(w, d) * 12 + 8);
    const c = [
      T(i - o, j - o, e, h),
      T(i + w + o, j - o, e, h),
      T(i + w + o, j + d + o, e, h),
      T(i - o, j + d + o, e, h),
    ];
    const s = box(i, j, w, d, h, e) + poly([c[1]!, c[2]!, ap], rs) + poly([c[3]!, c[2]!, ap], rl);
    return { s: s + windows(i, j, w, d, h, e, Math.max(2, Math.round(w * 2))), top: ap[1] };
  }
  function tower(
    i: number,
    j: number,
    r: number,
    h: number,
    e: number,
    [rl, rs]: [string, string],
    cone = true,
  ) {
    const [x, y] = P(i, j, e);
    const rx = r * TW * 0.5;
    const ry = rx / 2;
    const id = `w-t${Math.round(i * 10)}_${Math.round(j * 10)}`;
    let s = `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${WALL.stone}"/><stop offset=".55" stop-color="${WALL.stone}"/><stop offset="1" stop-color="${WALL.stoneS}"/></linearGradient>`;
    s += `<path d="M${x - rx} ${y - h}V${y}A${rx} ${ry} 0 0 0 ${x + rx} ${y}V${y - h}Z" fill="url(#${id})"/>`;
    s += `<ellipse cx="${x}" cy="${y - h}" rx="${rx}" ry="${ry}" fill="${WALL.stone}"/>`;
    for (let k = 0; k < Math.floor(h / 26); k++) {
      const wy = y - h + 16 + k * 24;
      const on = lit && hash(i, k, 2) > 0.2;
      s += `<rect x="${x - 2.5}" y="${wy}" width="5" height="8" rx="2.5" fill="${on ? '#F3C46E' : '#5A4A3A'}"/>`;
      if (on) glow(x, wy + 4);
    }
    if (!cone) {
      for (let k = -2; k <= 2; k++)
        s += `<rect x="${x + k * rx * 0.42 - 3}" y="${y - h - 6}" width="6" height="7" fill="${WALL.stone}"/>`;
      return { s, top: y - h - 6, x };
    }
    const ch = rx * 2.4;
    s += `<path d="M${x - rx - 3} ${y - h}L${x} ${y - h - ch}L${x + rx + 3} ${y - h}A${rx + 3} ${ry + 1.5} 0 0 1 ${x - rx - 3} ${y - h}Z" fill="${rl}"/>`;
    s += `<path d="M${x} ${y - h - ch}L${x + rx + 3} ${y - h}A${rx + 3} ${ry + 1.5} 0 0 1 ${x + rx * 0.2} ${y - h + ry + 1}Z" fill="${rs}"/>`;
    return { s, top: y - h - ch, x };
  }
  const dome = (x: number, y: number, rx: number, [rl, rs]: [string, string]) =>
    `<path d="M${x - rx} ${y}A${rx} ${rx * 0.9} 0 0 1 ${x + rx} ${y}Z" fill="${rl}"/><path d="M${x} ${y - rx * 0.9}A${rx} ${rx * 0.9} 0 0 1 ${x + rx} ${y}H${x + rx * 0.25}Z" fill="${rs}" opacity=".85"/>`;
  const shadow = (i: number, j: number, w: number, d: number, e: number) => {
    const [x, y] = P(i + w / 2 + 0.25, j + d / 2 + 0.15, e);
    return `<ellipse cx="${x}" cy="${y}" rx="${(w + d) * TW * 0.3}" ry="${(w + d) * TH * 0.28}" fill="rgba(40,30,30,.22)" filter="url(#w-soft)"/>`;
  };
  const flag = (x: number, y: number, col: string) =>
    `<path d="M${x} ${y}v-18" stroke="#3A2E24" stroke-width="1.4"/><path d="M${x} ${y - 18}l12 3-12 4Z" fill="${col}"/>`;
  const chimney = (x: number, y: number) =>
    `<rect x="${x - 3}" y="${y - 14}" width="6" height="12" fill="#8E6E57"/>`;
  const smoke = (x: number, y: number) =>
    `<g class="w-smoke" fill="rgba(235,228,220,.85)"><circle cx="${x}" cy="${y}" r="4"/><circle cx="${x}" cy="${y}" r="4"/><circle cx="${x}" cy="${y}" r="4"/></g>`;
  /** A lantern on a post by the door: lit when something is due today. */
  const lantern = (x: number, y: number) => {
    glow(x, y - 22, 14);
    return `<path d="M${x} ${y}v-20" stroke="#3A2E24" stroke-width="1.6"/><rect x="${x - 3.5}" y="${y - 27}" width="7" height="8" rx="1.5" fill="${night ? '#FFD27A' : '#F3C46E'}" stroke="#3A2E24" stroke-width="1"/>`;
  };

  interface Drawn {
    s: string;
    top: number;
    x?: number;
  }
  /** Each building type, drawn on a plot whose back corner is (i, j). */
  const DRAW: Record<BuildingType, (i: number, j: number, e: number, roof: [string, string]) => Drawn> = {
    lab: (i, j, e, roof) => {
      const t = tower(i + 0.4, j + 0.6, 0.5, 70, e, roof);
      const [x, y] = P(i + 1.15, j + 1.25, e);
      return {
        s: t.s + box(i + 0.7, j + 0.8, 0.9, 0.9, 22, e) + dome(x, y - 22, 14, roof) + chimney(x + 12, y - 16),
        top: t.top,
        x: t.x,
      };
    },
    scriptorium: (i, j, e, roof) => gable(i, j, 1.9, 1.1, 28, e, roof, 'i'),
    lecture: (i, j, e, roof) => hip(i, j, 1.6, 1.5, 32, e, roof),
    council: (i, j, e, roof) => {
      const t = tower(i + 0.6, j + 0.6, 0.7, 52, e, roof, false);
      return { s: t.s + flag(t.x, t.top, roof[0]), top: t.top - 18, x: t.x };
    },
    workshop: (i, j, e, roof) => {
      const g = gable(i, j, 1.1, 0.9, 20, e, roof, 'j');
      const [x, y] = P(i + 0.3, j + 0.2, e);
      return {
        s:
          g.s + `<circle cx="${x + 18}" cy="${y - 10}" r="5" fill="none" stroke="#7A5234" stroke-width="2"/>`,
        top: g.top,
      };
    },
    training: (i, j, e, roof) => {
      const [x, y] = P(i + 0.8, j + 0.8, e);
      const rx = 40;
      const ry = 20;
      let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#B8A27E"/><path d="M${x - rx} ${y}v-12a${rx} ${ry} 0 0 1 ${rx * 2} 0v12a${rx} ${ry} 0 0 0 -${rx * 2} 0Z" fill="#CFC6B6"/>`;
      s += `<ellipse cx="${x}" cy="${y - 12}" rx="${rx}" ry="${ry}" fill="none" stroke="#9E9486" stroke-width="2"/><ellipse cx="${x}" cy="${y - 2}" rx="${rx - 8}" ry="${ry - 5}" fill="#D9C08A"/>`;
      s += `<path d="M${x - rx} ${y}a${rx} ${ry} 0 0 0 ${rx * 2} 0v-12a${rx} ${ry} 0 0 1 -${rx * 2} 0Z" fill="#E3D9C6"/>`;
      s += flag(x - rx + 6, y - 10, roof[0]) + flag(x + rx - 6, y - 10, roof[0]);
      s += `<path d="M${x - 8} ${y - 2}v-14M${x + 8} ${y - 2}v-14M${x - 12} ${y - 12}h24" stroke="#7A5234" stroke-width="2.4"/>`;
      return { s, top: y - 36, x };
    },
    healer: (i, j, e, roof) => {
      const [x, y] = P(i + 0.7, j + 0.7, e);
      return {
        s: box(i, j, 1.4, 1.4, 24, e) + windows(i, j, 1.4, 1.4, 24, e, 2) + dome(x, y - 24, 26, roof),
        top: y - 48,
        x,
      };
    },
    tower: (i, j, e, roof) => tower(i + 0.55, j + 0.55, 0.55, 92, e, roof),
    cottage: (i, j, e, roof) => {
      const g = gable(i, j, 1.3, 1.0, 20, e, roof, 'i');
      const [x, y] = P(i + 1.0, j + 0.2, e);
      return { s: g.s + chimney(x, y - 30), top: g.top };
    },
    pavilion: (i, j, e, roof) => {
      const [x, y] = P(i + 0.55, j + 0.55, e);
      let s = '';
      for (const [dx, dy] of [
        [-18, -4],
        [18, -4],
        [-14, 6],
        [14, 6],
      ] as Pt[])
        s += `<path d="M${x + dx} ${y + dy}v-24" stroke="#F1E6CF" stroke-width="3"/>`;
      s += `<path d="M${x - 26} ${y - 24}L${x} ${y - 44}L${x + 26} ${y - 24}L${x} ${y - 14}Z" fill="${roof[0]}"/><path d="M${x} ${y - 44}L${x + 26} ${y - 24}L${x} ${y - 14}Z" fill="${roof[1]}"/>`;
      s += `<circle cx="${x - 24}" cy="${y + 4}" r="4" fill="#E88A9A"/><circle cx="${x + 26}" cy="${y + 2}" r="4" fill="#E88A9A"/>`;
      return { s, top: y - 50, x };
    },
    theatre: (i, j, e, roof) => tower(i + 0.7, j + 0.7, 0.75, 24, e, roof),
    watch: (i, j, e, roof) => tower(i + 0.4, j + 0.4, 0.32, 74, e, roof),
    airship: (i, j, e, roof) => {
      const a = P(i + 0.2, j + 0.1, e);
      const b = P(i + 1.4, j + 0.1, e);
      let s = poly([a, b, [b[0] - 30, b[1] + 15], [a[0] - 30, a[1] + 15]], '#A8754A');
      const x = a[0] - 44;
      const y = a[1] - 40;
      s += `<g class="w-bob"><ellipse cx="${x}" cy="${y}" rx="34" ry="15" fill="${roof[0]}"/><path d="M${x - 30} ${y + 4}a34 15 0 0 0 60 0Z" fill="${roof[1]}"/><path d="M${x - 14} ${y + 13}l-4 12M${x + 14} ${y + 13}l4 12" stroke="#4B3D33"/><rect x="${x - 20}" y="${y + 24}" width="40" height="10" rx="2" fill="#A8754A"/><path d="M${x - 34} ${y}l-10 -6v12Z" fill="${roof[1]}"/></g>`;
      return { s, top: y - 20, x };
    },
    market: (i, j, e, roof) => {
      let s = '';
      for (const [a, b, c] of [
        [0.1, 0.1, roof[0]],
        [0.9, 0.2, '#C9775E'],
        [0.3, 0.9, '#6576A8'],
      ] as [number, number, string][]) {
        const [x, y] = P(i + a + 0.3, j + b + 0.3, e);
        s += `<path d="M${x - 14} ${y}v-14M${x + 14} ${y}v-14" stroke="#7A5234" stroke-width="2"/><path d="M${x - 18} ${y - 14}L${x} ${y - 28}L${x + 18} ${y - 14}Z" fill="${c}"/><path d="M${x - 18} ${y - 14}h36" stroke="#FFF6E4" stroke-width="2" stroke-dasharray="4 4"/>`;
      }
      const [x, y] = P(i + 0.9, j + 0.7, e);
      return { s, top: y - 40, x };
    },
    counting: (i, j, e, roof) => gable(i, j, 1.3, 1.2, 26, e, roof, 'j'),
    archive: (i, j, e, roof) => hip(i, j, 1.4, 1.1, 24, e, roof),
    house: (i, j, e, roof) => gable(i, j, 1.2, 1.0, 22, e, roof, 'i'),
  };

  // ---------- objects, back to front ----------
  const objs: { depth: number; s: string }[] = [];
  const near: Pt[] = [];
  const place = (
    id: string,
    i: number,
    j: number,
    size: number,
    draw: (e: number) => Drawn,
    state?: Placed,
  ) => {
    const e = at(i + size / 2, j + size / 2);
    lit = !!state?.lit;
    const d = draw(e);
    let s = shadow(i, j, size, size, e) + d.s;
    const x = d.x ?? P(i + size / 2, j + size / 2, e)[0];
    if (state?.lit) s += lantern(...P(i + size + 0.1, j + size + 0.05, e));
    if (state?.banner) s += flag(x + 16, d.top + 16, SEAL);
    if (state?.smoke) s += smoke(x - 10, d.top + 4);
    objs.push({ depth: i + j + 2 * size, s });
    anchors[id] = [x, d.top];
    near.push([i + size / 2, j + size / 2]);
  };

  for (const b of placed) {
    const at0 = PLOT_AT[b.slot][b.plot];
    if (!at0) continue;
    place(b.id, at0[0], at0[1], 1.4, (e) => DRAW[b.type](at0[0], at0[1], e, ROOF[b.slot]), b);
  }

  // Landmarks in the middle: the Citadel (Goals), Observatory (Reviews), Shrine (Habits), Treasury (Vault).
  lit = false;
  place('citadel', 10.6, 10.6, 2.2, (e) => {
    const k = box(11.1, 11.1, 1.2, 1.2, 46, e, WALL.stone, WALL.stoneS);
    const ts = (
      [
        [10.8, 10.8],
        [12.6, 10.8],
        [10.8, 12.6],
        [12.6, 12.6],
      ] as Pt[]
    ).map(([a, b]) => tower(a, b, 0.42, 58, e, ROOF.centre));
    const [x, y] = P(11.7, 11.7, e);
    return {
      s:
        ts[0]!.s +
        ts[1]!.s +
        ts[2]!.s +
        k +
        windows(11.1, 11.1, 1.2, 1.2, 46, e, 2) +
        ts[3]!.s +
        flag(x, y - 46, ROOF.centre[0]),
      top: y - 76,
      x,
    };
  });
  place('observatory', 12.3, 14.2, 1.2, (e) => {
    const [x, y] = P(12.9, 14.8, e);
    return {
      s:
        box(12.3, 14.2, 1.2, 1.2, 20, e) +
        dome(x, y - 20, 24, ROOF.centre) +
        `<path d="M${x + 4} ${y - 36}l18 -14" stroke="#4B3D33" stroke-width="4" stroke-linecap="round"/>`,
      top: y - 48,
      x,
    };
  });
  place('shrine', 8.0, 12.2, 1, (e) => {
    const [x, y] = P(8.5, 12.6, e);
    glow(x, y - 46, 12);
    return {
      s: `<path d="M${x - 18} ${y}v-30M${x + 18} ${y}v-30" stroke="#CFC6B6" stroke-width="6"/><path d="M${x - 24} ${y - 30}h48" stroke="#9E9486" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y - 40}q-7-8 0-16 7 8 0 16Z" fill="#F2B45A"/>`,
      top: y - 58,
      x,
    };
  });
  place('treasury', 17.4, 6.4, 1.1, (e) => {
    const [x, y] = P(17.95, 6.95, e);
    return {
      s: box(17.4, 6.4, 1.1, 1.1, 22, e, WALL.stone, WALL.stoneS) + dome(x, y - 22, 20, ROOF.market),
      top: y - 44,
      x,
    };
  });

  // Trees and rocks on open ground (empty plots fill with trees too).
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const ci = i + 0.5;
      const cj = j + 0.5;
      if (
        !land(i, j) ||
        river(i, j) ||
        road(i, j) ||
        near.some(([a, b]) => Math.hypot(ci - a, cj - b) < 1.45)
      )
        continue;
      const g = groundOf(i, j);
      if (hash(i, j, 7) > { acad: 0.12, high: 0.34, hearth: 0.38, market: 0.1, centre: 0.22 }[g]) continue;
      if (Math.hypot(ci - C, cj - C) > radius(ci, cj) - 0.6) continue;
      const [x, y] = P(ci + (hash(i, j, 8) - 0.5) * 0.4, cj + (hash(i, j, 9) - 0.5) * 0.4, elev(i, j));
      let s: string;
      if (g === 'high' && hash(i, j, 10) > 0.55) {
        const h = 22 + 18 * hash(i, j, 11);
        s = `<polygon points="${pts([
          [x - 16, y + 4],
          [x - 2, y - h],
          [x + 6, y + 6],
        ])}" fill="#A59A90"/><polygon points="${pts([
          [x - 2, y - h],
          [x + 16, y + 2],
          [x + 6, y + 6],
        ])}" fill="#7E746C"/><polygon points="${pts([
          [x - 6, y - h + 10],
          [x - 2, y - h],
          [x + 3, y - h + 8],
        ])}" fill="#F4F1EA"/>`;
      } else if (g === 'high' || hash(i, j, 12) > 0.6) {
        const h = 26 + 10 * hash(i, j, 13);
        s = `<ellipse cx="${x + 3}" cy="${y + 2}" rx="9" ry="4" fill="rgba(40,30,30,.2)"/><rect x="${x - 1.5}" y="${y - 8}" width="3" height="9" fill="#6B4A33"/><polygon points="${pts(
          [
            [x - 10, y - 6],
            [x, y - h],
            [x + 10, y - 6],
          ],
        )}" fill="#5F8A55"/><polygon points="${pts([
          [x, y - h],
          [x + 10, y - 6],
          [x + 2, y - 6],
        ])}" fill="#46703F"/>`;
      } else {
        const r = 8 + 4 * hash(i, j, 14);
        s = `<ellipse cx="${x + 3}" cy="${y + 2}" rx="${r}" ry="${r / 2}" fill="rgba(40,30,30,.2)"/><rect x="${x - 1.5}" y="${y - 8}" width="3" height="9" fill="#6B4A33"/><circle cx="${x}" cy="${y - 8 - r * 0.8}" r="${r}" fill="#7FA862"/><path d="M${x} ${y - 8 - r * 1.8}a${r} ${r} 0 0 1 0 ${r * 2}Z" fill="#5E8A4A" opacity=".9"/><circle cx="${x - r * 0.35}" cy="${y - 8 - r * 1.15}" r="${r * 0.35}" fill="#9CC47A" opacity=".8"/>`;
      }
      objs.push({ depth: ci + cj, s });
    }

  objs.sort((a, b) => a.depth - b.depth);
  const sky = night
    ? '<stop offset="0" stop-color="#0E1530"/><stop offset=".6" stop-color="#1D2A4F"/><stop offset="1" stop-color="#3A3F66"/>'
    : '<stop offset="0" stop-color="#3B4870"/><stop offset=".42" stop-color="#9C7FA0"/><stop offset=".72" stop-color="#E7A98A"/><stop offset="1" stop-color="#F6CF9A"/>';
  const defs = `<defs><linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient>
<radialGradient id="w-sun" cx=".82" cy=".72" r=".5"><stop offset="0" stop-color="${night ? '#C9D4FF' : '#FFE2A8'}" stop-opacity="${night ? 0.22 : 0.85}"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient>
<radialGradient id="w-win"><stop offset="0" stop-color="#FFC966" stop-opacity="${night ? 0.75 : 0.45}"/><stop offset="1" stop-color="#FFC966" stop-opacity="0"/></radialGradient>
<linearGradient id="w-fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CCBDD"/><stop offset=".7" stop-color="#C9E4EE" stop-opacity=".7"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<filter id="w-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
  const stars = night
    ? Array.from(
        { length: 60 },
        (_, k) =>
          `<circle cx="${(hash(k, 1, 20) * VIEW.w + VIEW.x).toFixed(0)}" cy="${(hash(k, 2, 21) * 300 + VIEW.y).toFixed(0)}" r="${(0.6 + hash(k, 3, 22)).toFixed(1)}" fill="#FFF8E6" opacity="${(0.35 + 0.5 * hash(k, 4, 23)).toFixed(2)}"/>`,
      ).join('')
    : '';
  // Ambient motion lives inside the image, and stops for reduced motion.
  const style = `<style>@keyframes s{0%{transform:translate(0,0) scale(.6);opacity:0}25%{opacity:.7}100%{transform:translate(8px,-30px) scale(1.6);opacity:0}}.w-smoke circle{animation:s 3.6s linear infinite;transform-box:fill-box;transform-origin:center}.w-smoke circle:nth-child(2){animation-delay:1.2s}.w-smoke circle:nth-child(3){animation-delay:2.4s}@keyframes b{50%{transform:translateY(-4px)}}.w-bob{animation:b 4s ease-in-out infinite}@keyframes f{to{stroke-dashoffset:-20}}.w-foam path{stroke-dasharray:6 6;animation:f 1s linear infinite}@media (prefers-reduced-motion:reduce){.w-smoke circle,.w-bob,.w-foam path{animation:none}}</style>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" width="${VIEW.w}" height="${VIEW.h}">` +
    style +
    defs +
    `<rect x="${VIEW.x}" y="${VIEW.y}" width="${VIEW.w}" height="${VIEW.h}" fill="url(#w-sky)"/><rect x="${VIEW.x}" y="${VIEW.y}" width="${VIEW.w}" height="${VIEW.h}" fill="url(#w-sun)"/>` +
    stars +
    out.join('') +
    objs.map((o) => o.s).join('') +
    `<g style="mix-blend-mode:screen">${lights.join('')}</g></svg>`;
  return { svg, anchors };
}
