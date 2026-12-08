// Isometric painted-diorama renderer for the RPG world sketches (direction B).
// renderIsland({ox, oy, night}) -> { svg: string (no outer <svg>), anchors: {id: [x,y]} }
const TW = 48, TH = 24, L = 11; // tile width/height, elevation step
const N = 22, C = 10.5, R = 10.2;

const hash = (a, b, s = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); };
const radius = (i, j) => { const a = Math.atan2(j - C, i - C); return R + 0.9 * Math.sin(a * 3 + 0.6) + 0.6 * Math.sin(a * 5 + 2.1); };
const land = (i, j) => i >= 0 && j >= 0 && i < N && j < N && Math.hypot(i + 0.5 - C, j + 0.5 - C) < radius(i + 0.5, j + 0.5);
const river = (i, j) => i === 14 && j >= 3 && land(i, j);
const road = (i, j) => (j === 10 && i >= 4 && i <= 18) || (i === 10 && j >= 5 && j <= 17) || (i + j === 24 && i >= 11 && i <= 17 && j >= 7);
const elev = (i, j) => (j <= 5 && i >= 5 && i <= 13 ? (j <= 3 ? 2 : 1) : 0);
const regionOf = (i, j) => {
  if (j <= 6 && i >= 5 && i <= 14) return 'high';
  if (i >= 15) return 'market';
  if (j >= 14) return 'hearth';
  if (i <= 7) return 'acad';
  return 'centre';
};
const GROUND = { acad: [196, 190, 172], high: [118, 148, 92], hearth: [139, 176, 98], market: [206, 186, 132], centre: [150, 170, 110] };
const shade = ([r, g, b], k) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;

function renderIsland({ ox = 560, oy = 150, night = false } = {}) {
  const P = (i, j, e = 0) => [ox + (i - j) * (TW / 2), oy + (i + j) * (TH / 2) - e * L];
  const pts = (a) => a.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  const poly = (a, fill, extra = '') => `<polygon points="${pts(a)}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round" ${extra}/>`;
  const out = [], lights = [], anchors = {};

  // ---------- ground ----------
  const tiles = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (land(i, j)) tiles.push([i, j]);
  tiles.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const depth = (i, j) => 70 + 50 * hash(i, j, 3);
  for (const [i, j] of tiles) {
    const e = elev(i, j);
    const top = [P(i, j, e), P(i + 1, j, e), P(i + 1, j + 1, e), P(i, j + 1, e)];
    // +i face (right-front, in shade) and +j face (left-front, lit)
    const faces = [
      { nb: [i + 1, j], a: top[1], b: top[2], soil: [122, 80, 52], rock: [86, 76, 70], grass: [92, 120, 66] },
      { nb: [i, j + 1], a: top[2], b: top[3], soil: [158, 108, 70], rock: [112, 100, 92], grass: [112, 146, 80] },
    ];
    for (const f of faces) {
      const [ni, nj] = f.nb;
      const isLand = land(ni, nj);
      const drop = isLand ? (e - elev(ni, nj)) * L : depth(i, j) + e * L;
      if (drop <= 0) continue;
      const dn = (p, d) => [p[0], p[1] + d];
      if (!isLand) {
        const d = drop;
        out.push(poly([f.a, f.b, dn(f.b, 6), dn(f.a, 6)], `rgb(${f.grass})`));
        out.push(poly([dn(f.a, 6), dn(f.b, 6), dn(f.b, d * 0.55), dn(f.a, d * 0.5)], `rgb(${f.soil})`));
        const tip = d * (0.9 + 0.25 * hash(i, j, 9));
        out.push(poly([dn(f.a, d * 0.5), dn(f.b, d * 0.55), dn(f.b, d * 0.85), [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2 + tip], dn(f.a, d * 0.8)], `rgb(${f.rock})`));
        // strata line
        out.push(`<polyline points="${pts([dn(f.a, d * 0.3), dn(f.b, d * 0.33)])}" stroke="rgba(0,0,0,.12)" stroke-width="1.2" fill="none"/>`);
      } else {
        out.push(poly([f.a, f.b, dn(f.b, drop), dn(f.a, drop)], `rgb(${f.rock.map((v) => v + 20)})`));
      }
    }
    let base = GROUND[regionOf(i, j)];
    if (road(i, j)) base = [214, 192, 148];
    if (river(i, j)) base = [104, 160, 186];
    const k = 0.95 + 0.1 * hash(i, j, 1) + (e ? 0.04 : 0);
    out.push(poly(top, shade(base, k)));
    if (river(i, j)) out.push(`<polyline points="${pts([P(i + 0.25, j + 0.3, e), P(i + 0.55, j + 0.45, e)])}" stroke="rgba(255,255,255,.55)" stroke-width="1.3" stroke-linecap="round" fill="none"/>`);
    if (regionOf(i, j) === 'acad' && !road(i, j) && hash(i, j, 5) > 0.5) out.push(`<polyline points="${pts([P(i + 0.5, j, e), P(i + 0.5, j + 1, e)])}" stroke="rgba(90,80,60,.18)" stroke-width="1" fill="none"/>`);
    if (regionOf(i, j) === 'hearth' && hash(i, j, 6) > 0.72) {
      const [x, y] = P(i + 0.5, j + 0.5, e);
      out.push(`<circle cx="${x - 4}" cy="${y}" r="1.6" fill="#F0A8B0"/><circle cx="${x + 5}" cy="${y + 2}" r="1.6" fill="#FFF3C4"/>`);
    }
  }
  // waterfall where the river leaves the island
  let fall = 0; for (let j = 3; j < N; j++) if (river(14, j)) fall = j;
  {
    const a = P(14, fall + 1), b = P(15, fall + 1);
    out.push(`<polygon points="${pts([a, b, [b[0] - 2, b[1] + 170], [a[0] + 2, a[1] + 170]])}" fill="url(#fallg)"/>`);
    out.push(`<g class="foam" stroke="rgba(255,255,255,.8)" stroke-width="1.4" stroke-linecap="round"><path d="M${a[0] + 8} ${a[1] + 10}v26M${a[0] + 16} ${a[1] + 30}v30M${a[0] + 26} ${a[1] + 14}v22"/></g>`);
  }

  // ---------- objects (buildings, trees) sorted by depth ----------
  const objs = [];
  const at = (i, j) => elev(Math.floor(i), Math.floor(j));
  const WALL = { lit: '#F1E6CF', shade: '#C7B392', stone: '#CFC6B6', stoneS: '#9E9486', wood: '#A8754A', woodS: '#7A5234' };
  const ROOF = { acad: ['#6576A8', '#4A587F'], high: ['#7A9A5E', '#587345'], hearth: ['#C9775E', '#97533F'], market: ['#D8A64E', '#A87A2E'], centre: ['#9478A8', '#6B5282'] };

  function box(i, j, w, d, h, e, lit = WALL.lit, sh = WALL.shade) {
    const g = [P(i, j, e), P(i + w, j, e), P(i + w, j + d, e), P(i, j + d, e)];
    const up = (p) => [p[0], p[1] - h];
    let s = poly([g[1], g[2], up(g[2]), up(g[1])], sh); // +i face
    s += poly([g[3], g[2], up(g[2]), up(g[3])], lit); // +j face
    s += poly(g.map(up), lit);
    return { s, g, up };
  }
  function windows(i, j, w, d, h, e, n = 2, glow = true) {
    let s = '';
    for (let k = 0; k < n; k++) {
      const t = (k + 0.6) / (n + 0.2);
      const [x, y] = P(i + w * t, j + d, e);
      const lit = glow && hash(i, j, k) > 0.25;
      const col = lit ? (night ? '#FFD27A' : '#F3C46E') : '#5A4A3A';
      s += `<polygon points="${pts([[x - 3, y - h * 0.62 - 1.5], [x + 3, y - h * 0.62 + 1.5], [x + 3, y - h * 0.32 + 1.5], [x - 3, y - h * 0.32 - 1.5]])}" fill="${col}"/>`;
      if (lit) lights.push(`<circle cx="${x}" cy="${y - h * 0.47}" r="${night ? 12 : 7}" fill="url(#win)"/>`);
    }
    return s;
  }
  function gable(i, j, w, d, h, e, [rl, rs], along = 'i', over = 0.12) {
    const b = box(i, j, w, d, h, e);
    const rh = Math.min(w, d) * 13 + 6;
    let s = b.s;
    const T = (ii, jj) => { const p = P(ii, jj, e); return [p[0], p[1] - h]; };
    if (along === 'i') {
      const jm = j + d / 2;
      const r0 = T(i - over, jm), r1 = T(i + w + over, jm);
      r0[1] -= rh; r1[1] -= rh;
      s += poly([T(i - over, j - over), T(i + w + over, j - over), r1, r0], rs); // back slope
      s += poly([T(i + w, j), T(i + w, j + d), [r1[0] - 2, r1[1] + 3]], WALL.shade); // gable end
      s += poly([T(i - over, j + d + over), T(i + w + over, j + d + over), r1, r0], rl); // front slope
      s += `<polyline points="${pts([r0, r1])}" stroke="rgba(255,255,255,.25)" stroke-width="1" fill="none"/>`;
    } else {
      const im = i + w / 2;
      const r0 = T(im, j - over), r1 = T(im, j + d + over);
      r0[1] -= rh; r1[1] -= rh;
      s += poly([T(i - over, j - over), T(i - over, j + d + over), r1, r0], rl);
      s += poly([T(i + w + over, j - over), T(i + w + over, j + d + over), r1, r0], rs);
      s += poly([T(i, j + d), T(i + w, j + d), [r1[0], r1[1] + 3]], WALL.lit);
    }
    s += windows(i, j, w, d, h, e, Math.max(1, Math.round(w * 1.6)));
    return { s, top: T(i + w / 2, j + d / 2)[1] - rh };
  }
  function hip(i, j, w, d, h, e, [rl, rs]) {
    const b = box(i, j, w, d, h, e);
    const T = (ii, jj) => { const p = P(ii, jj, e); return [p[0], p[1] - h]; };
    const o = 0.12, rh = Math.min(w, d) * 12 + 8;
    const ap = T(i + w / 2, j + d / 2); ap[1] -= rh;
    const c = [T(i - o, j - o), T(i + w + o, j - o), T(i + w + o, j + d + o), T(i - o, j + d + o)];
    let s = b.s + poly([c[1], c[2], ap], rs) + poly([c[3], c[2], ap], rl);
    s += windows(i, j, w, d, h, e, Math.max(2, Math.round(w * 2)));
    return { s, top: ap[1] };
  }
  function tower(i, j, r, h, e, [rl, rs], cone = true) {
    const [x, y] = P(i, j, e);
    const rx = r * TW * 0.5, ry = rx / 2;
    const id = `t${Math.round(i * 10)}_${Math.round(j * 10)}`;
    let s = `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${WALL.stone}"/><stop offset=".55" stop-color="${WALL.stone}"/><stop offset="1" stop-color="${WALL.stoneS}"/></linearGradient>`;
    s += `<path d="M${x - rx} ${y - h}V${y}A${rx} ${ry} 0 0 0 ${x + rx} ${y}V${y - h}Z" fill="url(#${id})"/>`;
    s += `<ellipse cx="${x}" cy="${y - h}" rx="${rx}" ry="${ry}" fill="${WALL.stone}"/>`;
    for (let k = 0; k < Math.floor(h / 26); k++) {
      const wy = y - h + 16 + k * 24;
      const lit = hash(i, k, 2) > 0.3;
      s += `<rect x="${x - 2.5}" y="${wy}" width="5" height="8" rx="2.5" fill="${lit ? '#F3C46E' : '#5A4A3A'}"/>`;
      if (lit) lights.push(`<circle cx="${x}" cy="${wy + 4}" r="${night ? 12 : 7}" fill="url(#win)"/>`);
    }
    let top = y - h;
    if (cone) {
      const ch = rx * 2.4;
      s += `<path d="M${x - rx - 3} ${y - h}L${x} ${y - h - ch}L${x + rx + 3} ${y - h}A${rx + 3} ${ry + 1.5} 0 0 1 ${x - rx - 3} ${y - h}Z" fill="${rl}"/>`;
      s += `<path d="M${x} ${y - h - ch}L${x + rx + 3} ${y - h}A${rx + 3} ${ry + 1.5} 0 0 1 ${x + rx * 0.2} ${y - h + ry + 1}Z" fill="${rs}"/>`;
      top = y - h - ch;
    } else {
      for (let k = -2; k <= 2; k++) s += `<rect x="${x + k * rx * 0.42 - 3}" y="${y - h - 6 + Math.abs(k) * -0}" width="6" height="7" fill="${WALL.stone}"/>`;
      top = y - h - 6;
    }
    return { s, top, x };
  }
  function dome(x, y, rx, [rl, rs]) {
    return `<path d="M${x - rx} ${y}A${rx} ${rx * 0.9} 0 0 1 ${x + rx} ${y}Z" fill="${rl}"/><path d="M${x} ${y - rx * 0.9}A${rx} ${rx * 0.9} 0 0 1 ${x + rx} ${y}H${x + rx * 0.25}Z" fill="${rs}" opacity=".85"/>`;
  }
  function shadow(i, j, w, d, e) {
    const [x, y] = P(i + w / 2 + 0.25, j + d / 2 + 0.15, e);
    return `<ellipse cx="${x}" cy="${y}" rx="${(w + d) * TW * 0.3}" ry="${(w + d) * TH * 0.28}" fill="rgba(40,30,30,.22)" filter="url(#soft)"/>`;
  }
  const flag = (x, y, col) => `<path d="M${x} ${y}v-18" stroke="#3A2E24" stroke-width="1.4"/><path d="M${x} ${y - 18}l12 3-12 4Z" fill="${col}"/>`;
  const chimney = (x, y) => `<rect x="${x - 3}" y="${y - 14}" width="6" height="12" fill="#8E6E57"/><g class="smoke" fill="rgba(235,228,220,.8)"><circle cx="${x}" cy="${y - 16}" r="4"/><circle cx="${x}" cy="${y - 16}" r="4"/><circle cx="${x}" cy="${y - 16}" r="4"/></g>`;

  const B = []; // {id, d: depth, s, label: [x,y]}
  const add = (id, i, j, w, d, fn) => { const e = at(i + w / 2, j + d / 2); const r = fn(e); B.push({ id, depth: i + w + j + d, s: shadow(i, j, w, d, e) + r.s, label: [r.x ?? P(i + w / 2, j + d / 2, e)[0], r.top] }); };

  // Academy Quarter
  add('lab', 2.6, 7.4, 1.4, 1.4, (e) => { const t = tower(3.0, 8.0, 0.5, 70, e, ROOF.acad); const b = box(3.3, 8.2, 0.9, 0.9, 22, e); const [x, y] = P(3.75, 8.65, e); return { s: t.s + b.s + dome(x, y - 22, 14, ROOF.acad) + chimney(x + 12, y - 16), top: t.top, x: t.x }; });
  add('scriptorium', 4.4, 5.2, 2.2, 1.1, (e) => gable(4.4, 5.2, 2.2, 1.1, 28, e, ROOF.acad, 'i'));
  add('lecture', 4.6, 11.3, 1.9, 1.7, (e) => hip(4.6, 11.3, 1.9, 1.7, 32, e, ROOF.acad));
  add('council', 2.1, 12.1, 1.2, 1.2, (e) => { const t = tower(2.7, 12.7, 0.7, 52, e, ROOF.acad, false); return { s: t.s + flag(t.x, t.top, '#6576A8'), top: t.top - 18, x: t.x }; });
  add('workshop', 6.3, 8.2, 1.1, 0.9, (e) => { const g = gable(6.3, 8.2, 1.1, 0.9, 20, e, ROOF.acad, 'j'); const [x, y] = P(6.6, 8.4, e); return { s: g.s + `<circle cx="${x + 18}" cy="${y - 10}" r="5" fill="none" stroke="#7A5234" stroke-width="2"/>`, top: g.top }; });
  // Highlands
  add('training', 8.5, 2.6, 2.2, 2.2, (e) => {
    const [x, y] = P(9.6, 3.7, e); const rx = 50, ry = 25;
    let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#B8A27E"/><path d="M${x - rx} ${y}v-12a${rx} ${ry} 0 0 1 ${rx * 2} 0v12a${rx} ${ry} 0 0 0 -${rx * 2} 0Z" fill="#CFC6B6"/>`;
    s += `<ellipse cx="${x}" cy="${y - 12}" rx="${rx}" ry="${ry}" fill="none" stroke="#9E9486" stroke-width="2"/><ellipse cx="${x}" cy="${y - 2}" rx="${rx - 9}" ry="${ry - 5}" fill="#D9C08A"/>`;
    s += `<path d="M${x - rx} ${y}a${rx} ${ry} 0 0 0 ${rx * 2} 0v-12a${rx} ${ry} 0 0 1 -${rx * 2} 0Z" fill="#E3D9C6"/>`;
    s += flag(x - rx + 6, y - 10, '#7A9A5E') + flag(x + rx - 6, y - 10, '#7A9A5E') + `<path d="M${x - 8} ${y - 2}v-14M${x + 8} ${y - 2}v-14M${x - 12} ${y - 12}h24" stroke="#7A5234" stroke-width="2.4"/>`;
    return { s, top: y - 40, x };
  });
  add('healer', 11.6, 4.0, 1.4, 1.4, (e) => { const b = box(11.6, 4.0, 1.4, 1.4, 24, e); const [x, y] = P(12.3, 4.7, e); return { s: b.s + windows(11.6, 4.0, 1.4, 1.4, 24, e, 2) + dome(x, y - 24, 30, ROOF.high), top: y - 24 - 28, x }; });
  add('tower', 6.4, 1.6, 1.1, 1.1, (e) => tower(6.95, 2.15, 0.55, 96, e, ROOF.high));
  // Centre
  add('citadel', 10.6, 10.6, 2.2, 2.2, (e) => {
    const k = box(11.1, 11.1, 1.2, 1.2, 46, e, WALL.stone, WALL.stoneS);
    let s = '';
    const ts = [[10.8, 10.8], [12.6, 10.8], [10.8, 12.6], [12.6, 12.6]].map(([a, b]) => tower(a, b, 0.42, 58, e, ROOF.centre));
    s += ts[0].s + ts[1].s + ts[2].s + k.s + windows(11.1, 11.1, 1.2, 1.2, 46, e, 2) + ts[3].s;
    const [x] = P(11.7, 11.7, e);
    return { s: s + flag(x, P(11.7, 11.7, e)[1] - 46, '#9478A8'), top: P(11.7, 11.7, e)[1] - 46 - 30, x };
  });
  add('observatory', 12.3, 14.2, 1.2, 1.2, (e) => { const b = box(12.3, 14.2, 1.2, 1.2, 20, e); const [x, y] = P(12.9, 14.8, e); return { s: b.s + windows(12.3, 14.2, 1.2, 1.2, 20, e, 1) + dome(x, y - 20, 24, ROOF.centre) + `<path d="M${x + 4} ${y - 36}l18 -14" stroke="#4B3D33" stroke-width="4" stroke-linecap="round"/>`, top: y - 48, x }; });
  add('shrine', 8.0, 12.2, 1, 0.8, (e) => { const [x, y] = P(8.5, 12.6, e); const s = `<path d="M${x - 18} ${y}v-30M${x + 18} ${y}v-30" stroke="#CFC6B6" stroke-width="6"/><path d="M${x - 24} ${y - 30}h48" stroke="#9E9486" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y - 40}q-7-8 0-16 7 8 0 16Z" fill="#F2B45A"/>`; lights.push(`<circle cx="${x}" cy="${y - 46}" r="${night ? 22 : 12}" fill="url(#win)"/>`); return { s, top: y - 58, x }; });
  // Hearthvale
  add('cottage', 8.4, 16.0, 1.3, 1.0, (e) => { const g = gable(8.4, 16.0, 1.3, 1.0, 20, e, ROOF.hearth, 'i'); const [x, y] = P(9.4, 16.2, e); return { s: g.s + chimney(x, y - 30), top: g.top }; });
  add('pavilion', 5.6, 15.2, 1.1, 1.1, (e) => { const [x, y] = P(6.15, 15.75, e); let s = ''; for (const [dx, dy] of [[-18, -4], [18, -4], [-14, 6], [14, 6]]) s += `<path d="M${x + dx} ${y + dy}v-24" stroke="#F1E6CF" stroke-width="3"/>`; s += `<path d="M${x - 26} ${y - 24}L${x} ${y - 44}L${x + 26} ${y - 24}L${x} ${y - 14}Z" fill="${ROOF.hearth[0]}"/><path d="M${x} ${y - 44}L${x + 26} ${y - 24}L${x} ${y - 14}Z" fill="${ROOF.hearth[1]}"/>`; s += `<circle cx="${x - 24}" cy="${y + 4}" r="4" fill="#E88A9A"/><circle cx="${x + 26}" cy="${y + 2}" r="4" fill="#E88A9A"/>`; return { s: s + flag(x, y - 44, '#D8A64E'), top: y - 64, x }; });
  add('theatre', 11.0, 17.0, 1.4, 1.4, (e) => { const t = tower(11.7, 17.7, 0.75, 22, e, ['#C9775E', '#97533F']); return t; });
  add('watch', 3.4, 15.6, 0.8, 0.8, (e) => tower(3.8, 16.0, 0.32, 74, e, ROOF.hearth));
  add('airship', 6.0, 18.5, 1.2, 1.2, (e) => { const a = P(6.2, 18.6, e), b = P(7.4, 18.6, e); let s = poly([a, b, [b[0] - 30, b[1] + 15], [a[0] - 30, a[1] + 15]], '#A8754A'); const x = a[0] - 50, y = a[1] - 40; s += `<g class="bob"><ellipse cx="${x}" cy="${y}" rx="34" ry="15" fill="${ROOF.hearth[0]}"/><path d="M${x - 30} ${y + 4}a34 15 0 0 0 60 0Z" fill="${ROOF.hearth[1]}"/><path d="M${x - 14} ${y + 13}l-4 12M${x + 14} ${y + 13}l4 12" stroke="#4B3D33"/><rect x="${x - 20}" y="${y + 24}" width="40" height="10" rx="2" fill="#A8754A"/><path d="M${x - 34} ${y}l-10 -6v12Z" fill="${ROOF.hearth[1]}"/></g>`; return { s, top: y - 22, x }; });
  // Market Town
  add('market', 16.0, 8.4, 1.8, 1.4, (e) => { let s = ''; for (const [a, b, c] of [[16.1, 8.5, '#D8A64E'], [16.9, 8.6, '#C9775E'], [16.3, 9.3, '#6576A8']]) { const [x, y] = P(a + 0.3, b + 0.3, e); s += `<path d="M${x - 14} ${y}v-14M${x + 14} ${y}v-14" stroke="#7A5234" stroke-width="2"/><path d="M${x - 18} ${y - 14}L${x} ${y - 28}L${x + 18} ${y - 14}Z" fill="${c}"/><path d="M${x - 18} ${y - 14}h36" stroke="#FFF6E4" stroke-width="2" stroke-dasharray="4 4"/>`; } const [x, y] = P(16.9, 9.1, e); return { s, top: y - 44, x }; });
  add('counting', 17.6, 11.0, 1.3, 1.2, (e) => gable(17.6, 11.0, 1.3, 1.2, 26, e, ROOF.market, 'j'));
  add('archive', 15.3, 13.0, 1.4, 1.1, (e) => hip(15.3, 13.0, 1.4, 1.1, 24, e, ROOF.market));
  add('treasury', 17.4, 6.4, 1.1, 1.1, (e) => { const b = box(17.4, 6.4, 1.1, 1.1, 22, e, WALL.stone, WALL.stoneS); const [x, y] = P(17.95, 6.95, e); return { s: b.s + dome(x, y - 22, 20, ROOF.market), top: y - 44, x }; });
  // bridge
  { const [x, y] = P(14.5, 10.5); out.push(`<polygon points="${pts([P(14, 10.15), P(15, 10.15), P(15, 10.85), P(14, 10.85)])}" fill="#A8754A"/><path d="M${x - 24} ${y - 9}l24 12 24-12" stroke="#7A5234" stroke-width="2" fill="none"/>`); }

  // trees and rocks
  const occupied = (i, j) => B.some(() => false);
  const near = (i, j) => [['lab', 3.3, 8.1], ['scriptorium', 5.5, 5.7], ['lecture', 5.5, 12.1], ['council', 2.7, 12.7], ['workshop', 6.8, 8.6], ['training', 9.6, 3.7], ['healer', 12.3, 4.7], ['tower', 7, 2.2], ['citadel', 11.7, 11.7], ['observatory', 12.9, 14.8], ['shrine', 8.5, 12.6], ['cottage', 9, 16.5], ['pavilion', 6.1, 15.7], ['theatre', 11.7, 17.7], ['watch', 3.8, 16], ['airship', 6.8, 18.8], ['market', 16.9, 9.1], ['counting', 18.2, 11.6], ['archive', 16, 13.5], ['treasury', 17.9, 6.9]].some(([, a, b]) => Math.hypot(i - a, j - b) < 1.35);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const ci = i + 0.5, cj = j + 0.5;
    if (!land(i, j) || river(i, j) || road(i, j) || near(ci, cj)) continue;
    const reg = regionOf(i, j);
    const p = { acad: 0.12, high: 0.34, hearth: 0.38, market: 0.1, centre: 0.22 }[reg];
    if (hash(i, j, 7) > p) continue;
    if (Math.hypot(ci - C, cj - C) > radius(ci, cj) - 0.6) continue;
    const e = elev(i, j);
    const [x, y] = P(ci + (hash(i, j, 8) - 0.5) * 0.4, cj + (hash(i, j, 9) - 0.5) * 0.4, e);
    let s;
    if (reg === 'high' && hash(i, j, 10) > 0.55) {
      const h = 22 + 18 * hash(i, j, 11);
      s = `<polygon points="${pts([[x - 16, y + 4], [x - 2, y - h], [x + 6, y + 6]])}" fill="#A59A90"/><polygon points="${pts([[x - 2, y - h], [x + 16, y + 2], [x + 6, y + 6]])}" fill="#7E746C"/><polygon points="${pts([[x - 6, y - h + 10], [x - 2, y - h], [x + 3, y - h + 8]])}" fill="#F4F1EA"/>`;
    } else if (reg === 'high' || hash(i, j, 12) > 0.6) {
      const h = 26 + 10 * hash(i, j, 13);
      s = `<ellipse cx="${x + 3}" cy="${y + 2}" rx="9" ry="4" fill="rgba(40,30,30,.2)"/><rect x="${x - 1.5}" y="${y - 8}" width="3" height="9" fill="#6B4A33"/><polygon points="${pts([[x - 10, y - 6], [x, y - h], [x + 10, y - 6]])}" fill="#5F8A55"/><polygon points="${pts([[x, y - h], [x + 10, y - 6], [x + 2, y - 6]])}" fill="#46703F"/>`;
    } else {
      const r = 8 + 4 * hash(i, j, 14);
      s = `<ellipse cx="${x + 3}" cy="${y + 2}" rx="${r}" ry="${r / 2}" fill="rgba(40,30,30,.2)"/><rect x="${x - 1.5}" y="${y - 8}" width="3" height="9" fill="#6B4A33"/><circle cx="${x}" cy="${y - 8 - r * 0.8}" r="${r}" fill="#7FA862"/><path d="M${x} ${y - 8 - r * 1.8}a${r} ${r} 0 0 1 0 ${r * 2}Z" fill="#5E8A4A" opacity=".9"/><circle cx="${x - r * 0.35}" cy="${y - 8 - r * 1.15}" r="${r * 0.35}" fill="#9CC47A" opacity=".8"/>`;
    }
    B.push({ id: null, depth: ci + cj, s, label: null });
  }

  B.sort((a, b) => a.depth - b.depth);
  for (const b of B) { out.push(b.s); if (b.id) anchors[b.id] = b.label; }
  return { svg: out.join('\n'), lights: lights.join('\n'), anchors, P };
}

const DEFS = (night) => `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${night
  ? '<stop offset="0" stop-color="#0E1530"/><stop offset=".55" stop-color="#1D2A4F"/><stop offset="1" stop-color="#3A3F66"/>'
  : '<stop offset="0" stop-color="#3B4870"/><stop offset=".42" stop-color="#9C7FA0"/><stop offset=".72" stop-color="#E7A98A"/><stop offset="1" stop-color="#F6CF9A"/>'}</linearGradient>
<radialGradient id="sun" cx=".82" cy=".72" r=".5"><stop offset="0" stop-color="${night ? '#C9D4FF' : '#FFE2A8'}" stop-opacity="${night ? '.25' : '.85'}"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient>
<radialGradient id="win"><stop offset="0" stop-color="#FFC966" stop-opacity="${night ? '.75' : '.45'}"/><stop offset="1" stop-color="#FFC966" stop-opacity="0"/></radialGradient>
<linearGradient id="fallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CCBDD"/><stop offset=".7" stop-color="#C9E4EE" stop-opacity=".7"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<linearGradient id="lightdir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD9A0" stop-opacity="${night ? 0 : 0.22}"/><stop offset=".6" stop-color="#FFD9A0" stop-opacity="0"/><stop offset="1" stop-color="#3A3560" stop-opacity="${night ? 0 : 0.18}"/></linearGradient>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="cloud" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .25 0 0 0 0 .2 0 0 0 .06 0"/></filter>`;

const CSS = `
@keyframes smoke{0%{transform:translate(0,0) scale(.6);opacity:0}25%{opacity:.7}100%{transform:translate(8px,-30px) scale(1.6);opacity:0}}
.smoke circle{animation:smoke 3.6s linear infinite;transform-box:fill-box;transform-origin:center}
.smoke circle:nth-child(2){animation-delay:1.2s}.smoke circle:nth-child(3){animation-delay:2.4s}
@keyframes bob{50%{transform:translateY(-4px)}}.bob{animation:bob 4s ease-in-out infinite}
@keyframes foam{to{stroke-dashoffset:-20}}.foam path{stroke-dasharray:6 6;animation:foam 1s linear infinite}
@keyframes drift{to{transform:translateX(30px)}}.drift{animation:drift 30s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){.smoke circle,.bob,.foam path,.drift{animation:none}}`;

module.exports = { renderIsland, DEFS, CSS };
