// Builds the direction-B (painted diorama) sketches into docs/proposals/sketches-rpg/
const fs = require('fs');
const path = require('path');
const { renderIsland, DEFS, CSS } = require('./diorama.js');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400;0,500;0,700;1,400&family=Alegreya+SC:wght@500;700&family=Alegreya+Sans:wght@400;500;700&display=swap" rel="stylesheet">`;

const PLACES = {
  lab: ['Alchemist’s Lab', 'Research', { smoke: 1 }],
  scriptorium: ['Scriptorium', 'Thesis', { due: 1, overdue: 1 }],
  lecture: ['Lecture Hall', 'Coursework', { deadline: 'Fri' }],
  council: ['Council Chamber', 'Adviser Meetings', { due: 1, overdue: 1 }],
  workshop: ['Workshop', 'Ideas & Projects', {}],
  training: ['Training Grounds', 'Gym & Fitness', { due: 1 }],
  healer: ['Healer’s Sanctuary', 'Health', { due: 1 }],
  tower: ['Tower of Knowledge', 'Learning & Skills', {}],
  citadel: ['The Citadel', 'Goals', {}],
  observatory: ['Observatory', 'Reviews', {}],
  shrine: ['Shrine of Vows', 'Habits', { due: 1 }],
  cottage: ['Your Cottage', 'Home · Journal', {}],
  pavilion: ['Rose Pavilion', 'Dates & Occasions', { deadline: 'Sat' }],
  theatre: ['Theatre', 'Movies & Series', {}],
  watch: ['Watchtower', 'Places', {}],
  airship: ['Airship Dock', 'Trips', {}],
  market: ['Market Stalls', 'Shopping', {}],
  counting: ['Counting House', 'Expenses', {}],
  archive: ['Archive', 'Documents', {}],
  treasury: ['Treasury', 'Vault', {}],
};

const BASE = `
:root{--ink:#26202C;--soft:#6A5E66;--paper:#FCF7EC;--gold:#C08A2E;--seal:#B4442F;--line:rgba(60,45,60,.14)}
*{box-sizing:border-box;margin:0;padding:0}
body{color:var(--ink);font:15px/1.45 "Alegreya Sans",system-ui,sans-serif;overflow:hidden;position:relative;background:#3B4870}
.serif{font-family:Alegreya,serif}.num{font-variant-numeric:tabular-nums lining-nums}.soft{color:var(--soft)}
.pane{background:var(--paper);border-radius:14px;box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 10px 30px rgba(20,15,40,.28),0 0 0 1px rgba(255,255,255,.35)}
kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;font:700 11px "Alegreya Sans";color:var(--ink);background:#fff;border:1px solid rgba(60,45,60,.22);border-radius:5px;box-shadow:0 1px 0 rgba(60,45,60,.25)}
.seal{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--seal);color:#fff;font:700 11px "Alegreya Sans"}
.box{width:18px;height:18px;border:1.6px solid var(--ink);border-radius:5px;flex:none;position:relative;background:#fff}
.box.on{background:var(--ink)}.box.on::after{content:"";position:absolute;left:5px;top:1px;width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(40deg)}
.late{color:var(--seal)}
${CSS}`;

const placed = [];
const label = (id, [x, y], night) => {
  const [name, plain, st] = PLACES[id];
  const w = Math.max(name.length * 7.2, plain.length * 5.8) + 22;
  let yy = y - 40;
  const hit = (yv) => placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 4 && Math.abs(p.y - yv) < 37);
  for (let k = 0; k < 16 && hit(yy); k++) yy -= 8;
  placed.push({ x, y: yy, w });
  let s = `<g class="tag" transform="translate(${x.toFixed(1)} ${yy.toFixed(1)})">`;
  s += `<path d="M0 34V${(y - 4 - yy).toFixed(0)}" stroke="rgba(252,247,236,.8)" stroke-width="1.3"/>`;
  s += `<rect x="${-w / 2}" y="0" width="${w}" height="34" rx="9" fill="rgba(252,247,236,${night ? 0.9 : 0.93})" ${st.due ? 'stroke="#C08A2E" stroke-width="1.6"' : ''}/>`;
  s += `<text y="15" text-anchor="middle" font-family="Alegreya SC" font-weight="700" font-size="13" fill="#26202C">${name}</text>`;
  s += `<text y="28" text-anchor="middle" font-family="Alegreya Sans" font-size="11" fill="#6A5E66">${plain}</text>`;
  if (st.due) s += `<g transform="translate(${-w / 2 + 2} 2)"><circle r="7" fill="#FFC966"/><circle r="12" fill="#FFC966" opacity=".25"/></g>`;
  if (st.overdue) s += `<g transform="translate(${w / 2 - 2} 2)"><circle r="9" fill="#B4442F" stroke="#FCF7EC" stroke-width="1.5"/><text y="4" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="11" fill="#fff">1</text></g>`;
  if (st.deadline) s += `<g transform="translate(${w / 2 - 4} -4)"><rect x="-16" y="-8" width="32" height="16" rx="8" fill="#B4442F"/><text y="4" text-anchor="middle" font-family="Alegreya Sans" font-weight="700" font-size="10.5" fill="#fff">${st.deadline}</text></g>`;
  return s + '</g>';
};

function scene({ W, H, ox, oy, night, labels = true, focus, regionNames = [], k = 1 }) {
  placed.length = 0;
  const isl = renderIsland({ ox: 0, oy: 0, night });
  const T = ([x, y]) => [ox + x * k, oy + y * k];
  const tf = `transform="translate(${ox} ${oy}) scale(${k})"`;
  for (const id in isl.anchors) isl.anchors[id] = T(isl.anchors[id]);
  const P0 = isl.P;
  isl.P = (i, j, e) => T(P0(i, j, e));
  let s = `<svg class="scene" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><defs>${DEFS(night)}</defs>`;
  s += `<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="${H}" fill="url(#sun)"/>`;
  if (night) {
    for (let k = 0; k < 90; k++) { const x = (Math.sin(k * 91.3) * 0.5 + 0.5) * W, y = (Math.sin(k * 37.7) * 0.5 + 0.5) * H * 0.55; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${k % 7 ? 0.8 : 1.4}" fill="#fff" opacity="${0.4 + (k % 5) * 0.12}"/>`; }
    s += `<circle cx="${W * 0.86}" cy="${H * 0.16}" r="26" fill="#F4EFD8"/><circle cx="${W * 0.86 + 10}" cy="${H * 0.16 - 6}" r="24" fill="#1A2448"/>`;
  }
  const cl = night ? 'rgba(120,130,180,.35)' : 'rgba(255,236,220,.75)';
  s += `<g class="drift" filter="url(#cloud)" fill="${cl}"><ellipse cx="${W * 0.12}" cy="${H * 0.22}" rx="120" ry="26"/><ellipse cx="${W * 0.62}" cy="${H * 0.12}" rx="160" ry="22"/></g>`;
  s += `<g ${tf}>${isl.svg}</g>`;
  s += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#lightdir)" style="mix-blend-mode:soft-light" pointer-events="none"/>`;
  if (night) s += `<rect width="${W}" height="${H}" fill="#2A3768" opacity=".5" style="mix-blend-mode:multiply"/>`;
  s += `<g ${tf}>${isl.lights}</g>`;
  s += `<g filter="url(#cloud)" fill="${night ? 'rgba(90,100,150,.55)' : 'rgba(255,240,228,.9)'}"><ellipse cx="${ox - 360 * k}" cy="${oy + 560 * k}" rx="${300 * k}" ry="50"/><ellipse cx="${ox + 40 * k}" cy="${oy + 620 * k}" rx="${420 * k}" ry="60"/><ellipse cx="${ox + 420 * k}" cy="${oy + 570 * k}" rx="${260 * k}" ry="45"/></g>`;
  if (focus && isl.anchors[focus]) { const [x, y] = isl.anchors[focus]; s += `<ellipse cx="${x}" cy="${y + 70}" rx="80" ry="40" fill="none" stroke="#FFE2A8" stroke-width="2" stroke-dasharray="5 5" opacity=".9"/>`; }
  if (labels) for (const id of Object.keys(isl.anchors)) s += label(id, isl.anchors[id], night);
  if (regionNames) {
    // Region banners: dark pills read on both sky and cloud.
    const rn = (x, y, t, p) => { const w = t.length * 11 + 40; return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-20" width="${w}" height="44" rx="22" fill="rgba(38,32,44,.62)"/><text y="1" text-anchor="middle" font-family="Alegreya SC" font-weight="700" font-size="15" letter-spacing="3" fill="#FCF7EC">${t}</text><text y="17" text-anchor="middle" font-family="Alegreya" font-style="italic" font-size="12.5" fill="#E9DCC8">${p}</text></g>`; };
    for (const r of regionNames) s += rn(...r);
  }
  s += `<rect width="${W}" height="${H}" filter="url(#grain)" pointer-events="none"/></svg>`;
  return s;
}

// ---------- HUD ----------
const ICONS = {
  scroll: '<path d="M6 4h11a3 3 0 0 1 3 3v1h-4"/><path d="M6 4a3 3 0 0 0-3 3v1h3"/><path d="M6 4v13a3 3 0 0 0 3 3h9a2 2 0 0 0 2-2v-1H10v1a2 2 0 0 1-4 0"/><path d="M10 9h6M10 12h6"/>',
  log: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2Z"/><path d="M5 17a2 2 0 0 1 2-2h12"/><path d="M9 7h6M9 10h4"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>',
  courier: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 7l9 6 9-6"/>',
  bag: '<path d="M5 9h14l-1 11H6Z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/><path d="M5 13h14"/>',
  journal: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6Z"/><path d="M9 3v18"/><path d="M12 9c1.5-2 4 0 0 3-4-3-1.5-5 0-3Z"/>',
  char: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
  almanac: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
};
const ico = (k, sz = 24) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
const act = (k, l, key, on) => `<div class="act${on ? ' on' : ''}">${ico(k)}<span>${l}</span><kbd>${key}</kbd></div>`;
const HUD_CSS = `
.scene{position:absolute;inset:0}
.crest{position:absolute;left:20px;top:18px;display:flex;align-items:center;gap:14px;padding:10px 18px 10px 10px}
.emblem{width:50px;height:50px;border-radius:50%;background:linear-gradient(160deg,#F6D79A,#C08A2E);display:grid;place-items:center;font:700 22px "Alegreya SC";color:#26202C;box-shadow:inset 0 -3px 0 rgba(0,0,0,.15),0 0 0 3px #FCF7EC}
.crest h1{font:700 17px "Alegreya SC";letter-spacing:.03em}
.xp{height:7px;width:180px;background:rgba(60,45,60,.12);border-radius:4px;margin-top:6px;overflow:hidden}.xp i{display:block;height:100%;width:42%;background:linear-gradient(90deg,#C08A2E,#F2C46B);border-radius:4px}
.top{position:absolute;right:20px;top:18px;display:flex;gap:10px}
.top .pane{height:44px;display:flex;align-items:center;gap:10px;padding:0 14px;font-size:14px}
.ico{width:44px;padding:0!important;justify-content:center;position:relative}.ico .seal{position:absolute;right:-6px;top:-6px}
.tracker{position:absolute;right:20px;top:80px;width:300px;padding:16px 18px}
.tracker h2,.h{font:700 13px "Alegreya SC";letter-spacing:.04em;color:var(--soft);display:flex;justify-content:space-between;align-items:center}
.q{display:flex;gap:12px;padding:10px 0;border-top:1px solid var(--line)}.q:first-of-type{border-top:0}
.q b{font-weight:500;font-size:16px;display:block}.q small{font-size:13px;color:var(--soft)}
.more{display:flex;justify-content:space-between;align-items:center;margin-top:4px;padding-top:12px;border-top:1px solid var(--line);font-size:14px}
.actions{position:absolute;left:50%;transform:translateX(-50%);bottom:18px;display:flex;gap:2px;padding:6px;border-radius:18px}
.act{display:flex;flex-direction:column;align-items:center;gap:3px;width:76px;padding:7px 0 6px;border-radius:12px;font-size:12.5px;color:var(--ink)}
.act.on{background:#26202C;color:#FCF7EC}.act.on kbd{background:#3A3240;color:#FCF7EC;border-color:#4A4150}
.act kbd{height:17px;min-width:17px;font-size:10px}
.sep{width:1px;background:var(--line);margin:8px 6px}
.hot{width:60px}.hot .dot{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;color:#fff;font:700 13px "Alegreya SC"}`;
const HUD = (active, night) => `
<div class="crest pane"><div class="emblem">S</div><div><h1>Your Realm · Level 12</h1><div class="soft" style="font-size:13px">Today: 2 of 7 quests · 3 vows kept</div><div class="xp"><i></i></div></div></div>
<div class="top"><div class="pane num">${ico(night ? 'moon' : 'sun', 18)}Wed 25 Nov · ${night ? '23:10' : '19:52'} · <span class="serif" style="font-style:italic">${night ? 'Night' : 'Dusk'}</span><span style="width:7px;height:7px;border-radius:50%;background:#5E9A5A;display:inline-block" title="Synced"></span></div>
<div class="pane ico">${ico('courier', 22)}<span class="seal">3</span></div><div class="pane ico">${ico('gear', 22)}</div></div>
${NAV(active)}`;
const NAV = (active) => `<nav class="actions pane">
${act('map', 'Map', 'M', active === 'map')}${act('scroll', 'Scroll', 'Q', active === 'scroll')}${act('log', 'Quest Log', 'L')}${act('courier', 'Courier', 'I')}${act('bag', 'Satchel', 'B')}${act('journal', 'Journal', 'J')}${act('char', 'Character', 'C')}${act('almanac', 'Almanac', 'A')}
<span class="sep"></span>
<div class="act hot"><span class="dot" style="background:#4E5C8C">T</span><span>Thesis</span><kbd>1</kbd></div><div class="act hot"><span class="dot" style="background:#4E5C8C">R</span><span>Research</span><kbd>2</kbd></div><div class="act hot"><span class="dot" style="background:#4F6B3A">G</span><span>Gym</span><kbd>3</kbd></div><div class="act hot"><span class="dot" style="background:#9A4E38">H</span><span>Home</span><kbd>4</kbd></div>
</nav>`;
const TRACKER = (night) => `<aside class="tracker pane"><h2>Tracked quests <kbd>T</kbd></h2>
<div class="q"><span class="box"></span><span><b>Write intro</b><small class="num"><span class="late">Overdue</span> · 20:15, moved from 19:00 · Scriptorium</small></span></div>
<div class="q"><span class="box"></span><span><b>Email supervisor</b><small class="num"><span class="late">Overdue</span> · 22:24 · Council Chamber</small></span></div>
${night ? '' : '<div class="q"><span class="box"></span><span><b>Dinner</b><small class="num">21:44 · Healer’s Sanctuary</small></span></div>'}
<div class="q"><span class="box"></span><span><b>Push day</b><small class="num">60 min · Training Grounds</small></span></div>
<div class="more"><span>${night ? 'Bedtime 23:30 · 2 can move to tomorrow' : '4 more on the Scroll'}</span><span>Open <kbd>Q</kbd></span></div></aside>`;

const page = (title, css, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${FONTS}<style>${BASE}${css}</style></head><body>${body}</body></html>`;

// 1. World at dusk, with a hover card
const PEEK = `.peek{position:absolute;padding:14px 16px;width:258px}.peek h3{font:700 18px "Alegreya SC"}.peek p{font-size:14px;margin-top:6px}.peek .row{display:flex;justify-content:space-between;margin-top:10px;font-size:13px;color:var(--soft)}`;
fs.writeFileSync(path.join(out, 'world-dusk.html'), page('Realm — Dusk', `html,body{width:1440px;height:900px}${HUD_CSS}${PEEK}`,
  `${scene({ W: 1440, H: 900, ox: 560, oy: 120, k: 1.3, regionNames: [[170, 130, 'THE ACADEMY QUARTER', 'Work'], [960, 80, 'THE HIGHLANDS', 'Self-Improvement'], [150, 640, 'HEARTHVALE', 'Personal Life'], [1060, 600, 'MARKET TOWN', 'Miscellaneous']], night: false, focus: 'training' })}${HUD('map', false)}${TRACKER(false)}
<div class="peek pane" style="left:836px;top:118px;width:240px"><h3>Training Grounds</h3><div class="soft" style="font-size:13px">Gym &amp; Fitness · The Highlands</div><p><b>Today: Push day</b>, 60 min, planned 18:30</p><p class="num">3 of 5 sessions this week · 4 weeks on plan</p><div class="row"><span>Enter <kbd>Enter</kbd></span><span>Fast travel <kbd>3</kbd></span></div></div>`));

// 2. World at night
fs.writeFileSync(path.join(out, 'world-night.html'), page('Realm — Night', `html,body{width:1440px;height:900px}${HUD_CSS}`,
  `${scene({ W: 1440, H: 900, ox: 560, oy: 120, k: 1.3, regionNames: [[170, 130, 'THE ACADEMY QUARTER', 'Work'], [960, 80, 'THE HIGHLANDS', 'Self-Improvement'], [150, 640, 'HEARTHVALE', 'Personal Life'], [1060, 600, 'MARKET TOWN', 'Miscellaneous']], night: true })}${HUD('map', true)}${TRACKER(true)}`));

// 3. Quest scroll over the dusk world
fs.writeFileSync(path.join(out, 'quest-scroll.html'), page('Realm — Quest Scroll', `html,body{width:1440px;height:900px}${HUD_CSS}
.dim{position:absolute;inset:0;background:rgba(30,22,40,.45);backdrop-filter:blur(3px)}
.scroll{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:640px;height:800px}
.roller{position:absolute;left:-22px;right:-22px;height:26px;border-radius:13px;background:linear-gradient(180deg,#9A6A3E,#6B4424 60%,#4A2E18);box-shadow:0 4px 10px rgba(0,0,0,.35)}
.roller::before,.roller::after{content:"";position:absolute;top:-4px;width:22px;height:34px;border-radius:9px;background:linear-gradient(180deg,#E8BE6A,#A8782C)}
.roller::before{left:-6px}.roller::after{right:-6px}.roller.t{top:0}.roller.b{bottom:0}
.sheet{position:absolute;left:0;right:0;top:13px;bottom:13px;background:linear-gradient(90deg,rgba(120,90,60,.16),transparent 6%,transparent 94%,rgba(120,90,60,.16)),#F8F0DC;padding:28px 46px 20px}
.head{display:flex;justify-content:space-between;align-items:flex-start}
.sheet h1{font:500 38px/1.1 Alegreya,serif}
.lede{font-size:16px;margin-top:6px}
.notice{margin:14px 0 4px;padding:10px 14px;border-radius:10px;background:rgba(192,138,46,.12);display:flex;justify-content:space-between;align-items:center;font-size:14.5px}
.btn{font:700 13.5px "Alegreya Sans";color:var(--ink);background:#fff;border:1px solid rgba(60,45,60,.2);box-shadow:0 1px 0 rgba(60,45,60,.25);border-radius:8px;padding:5px 12px}
.sheet h2{font:700 13px "Alegreya SC";letter-spacing:.05em;color:var(--soft);margin:14px 0 2px;display:flex;align-items:center;gap:10px}
.sheet h2::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(60,45,60,.25),transparent)}
.row{display:grid;grid-template-columns:22px 52px 1fr auto;gap:12px;align-items:baseline;padding:7px 0;border-bottom:1px dashed rgba(60,45,60,.18);position:relative}
.row .box{align-self:center}.t{font-weight:700}.row b{font-weight:500;font-size:17px}.row small{font-size:13px;color:var(--soft)}
.where{font-size:13px;color:var(--soft);font-style:italic;font-family:Alegreya,serif}
.row.done b{text-decoration:line-through;color:var(--soft)}
.stamp{position:absolute;right:120px;top:2px;transform:rotate(-9deg);font:700 15px "Alegreya SC";letter-spacing:.12em;color:var(--seal);border:2px solid var(--seal);border-radius:6px;padding:1px 9px}
.vows{display:flex;gap:10px;margin-top:8px}.vow{flex:1;display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.6);font-size:15px}.vow small{display:block;font-size:12.5px;color:var(--soft)}
.foot{margin-top:12px;display:flex;justify-content:space-between;font-size:14px;color:var(--soft)}
.toast{position:absolute;right:28px;bottom:110px;width:330px;padding:12px 14px;display:flex;gap:12px;align-items:center}
.toast .ring{width:34px;height:34px;border-radius:50%;background:linear-gradient(160deg,#F6D79A,#C08A2E);display:grid;place-items:center;color:#fff;font:700 16px Alegreya}`,
  `${scene({ W: 1440, H: 900, ox: 560, oy: 120, k: 1.3, night: false })}${HUD('scroll', false)}<div class="dim"></div>
<div class="scroll"><div class="roller t"></div><div class="sheet">
<div class="head"><div><h1>Wednesday, 25 November</h1><p class="lede num">Four quests remain. Dinner is at <b>21:44</b>.</p></div><span class="soft" style="font-size:13px;margin-top:8px">Close <kbd>Q</kbd> <kbd>Esc</kbd></span></div>
<div class="notice"><span><b>Your route changed.</b> You started late, so two quests moved.</span><span style="display:flex;gap:8px"><span class="btn">Review</span><span class="btn">Restore</span></span></div>
<h2>Timed</h2>
<div class="row done"><span class="box on"></span><span class="t num">15:00</span><span><b>Group meeting</b></span><span class="where">Council Chamber</span><span class="stamp">Done</span></div>
<div class="row"><span class="box"></span><span class="t num">20:15</span><span><b>Write intro</b><br><small class="num"><span class="late">Overdue</span> · moved from <s>19:00</s> · Urgent</small></span><span class="where">Scriptorium</span></div>
<div class="row"><span class="box"></span><span class="t num">21:44</span><span><b>Dinner</b></span><span class="where">Healer’s Sanctuary</span></div>
<div class="row"><span class="box"></span><span class="t num">22:24</span><span><b>Email supervisor</b><br><small class="num"><span class="late">Overdue</span> · moved from <s>20:00</s></small></span><span class="where">Council Chamber</span></div>
<h2>Any time today</h2>
<div class="row"><span class="box"></span><span></span><span><b>Write report</b></span><span class="where">Clerk’s Office</span></div>
<h2>Vows</h2>
<div class="vows"><div class="vow"><span class="box on"></span><span>Meditate<small>5 of 7 days</small></span></div><div class="vow"><span class="box"></span><span>Read a paper<small>3 of 7 days</small></span></div><div class="vow"><span class="box"></span><span>Push day<small>60 min · Training</small></span></div></div>
<h2>Coming up</h2>
<div class="row"><span></span><span class="t">Fri</span><span><b>Submit SMAI assignment</b></span><span class="where">Lecture Hall</span></div>
<div class="row" style="border-bottom:0"><span></span><span class="t">Sat</span><span><b>Mom’s birthday</b></span><span class="where">Rose Pavilion</span></div>
<div class="foot"><span>+ New quest <kbd>N</kbd></span><span>All quests in the Quest Log <kbd>L</kbd></span></div>
</div><div class="roller b"></div></div>
<div class="toast pane"><div class="ring">✓</div><div style="flex:1"><b style="font:700 14px 'Alegreya SC'">Quest complete</b><div style="font-size:14px">Group meeting · Academy Quarter</div></div><span class="btn">Undo</span></div>`));

// 4. Building interior: the camera zooms into the Training Grounds
const zoomScene = scene({ W: 1440, H: 900, ox: 560, oy: 120, k: 1.3, night: false, labels: false, regionNames: [] })
  .replace('viewBox="0 0 1440 900"', 'viewBox="560 215 380 237" preserveAspectRatio="xMidYMid slice"');
fs.writeFileSync(path.join(out, 'building.html'), page('Realm — Training Grounds', `html,body{width:1440px;height:900px}${HUD_CSS}
.zoom{position:absolute;inset:0}.zoom svg{width:1440px;height:900px}
.veil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(30,22,40,0) 20%,rgba(30,22,40,.55) 55%,rgba(30,22,40,.7))}
.crumbs{position:absolute;left:20px;top:18px;display:flex;gap:10px;align-items:center;height:44px;padding:0 16px;font-size:14px}
.title{position:absolute;left:40px;top:300px;color:#FCF7EC;text-shadow:0 2px 12px rgba(0,0,0,.35)}
.title h1{font:500 56px/1 Alegreya,serif}.title .sub{font:italic 20px Alegreya,serif;opacity:.9;margin-top:6px}
.stats{display:flex;gap:30px;margin-top:16px;font-size:15px}.stats b{font:700 24px "Alegreya Sans";display:block}
.cols{position:absolute;left:20px;right:20px;top:470px;display:grid;grid-template-columns:1.1fr 1.3fr 1fr;gap:18px;align-items:start}
.card{padding:18px 22px}
.ex{display:grid;grid-template-columns:1fr auto;padding:8px 0;border-top:1px solid var(--line);font-size:16px}.ex span:last-child{color:var(--soft);font-size:14px}
.btnp{font:700 15px "Alegreya Sans";color:#FCF7EC;background:#26202C;border-radius:10px;padding:9px 18px;display:inline-block}
.week{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:8px}
.day{border-radius:10px;padding:9px 4px 10px;text-align:center;background:rgba(255,255,255,.7)}
.day .d{font:700 12px "Alegreya SC";color:var(--soft)}.day b{display:block;font-weight:500;font-size:15px;margin:6px 0 4px}.day small{font-size:12px;color:var(--soft)}
.day.today{background:#26202C;color:#FCF7EC}.day.today .d,.day.today small{color:#E9DCC8}
.day.rest{background:transparent;border:1.5px dashed rgba(60,45,60,.3)}
.tick{color:#4E7A43;font-weight:700}
.pr{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line);font-size:15px}
.qq{display:flex;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:15px}`,
  `<div class="zoom">${zoomScene}</div><div class="veil"></div>
<div class="crumbs pane"><span class="soft">Realm</span> › <span class="soft">The Highlands</span> › <b>Training Grounds</b><span style="margin-left:14px" class="soft">Back to map <kbd>Esc</kbd></span></div>
<div class="top"><div class="pane ico">${ico('courier', 22)}<span class="seal">3</span></div></div>
<div class="title"><h1>Training Grounds</h1><div class="sub">Gym &amp; Fitness · The Highlands</div>
<div class="stats num"><span><b>3 of 5</b>sessions this week</span><span><b>4 weeks</b>on plan in a row</span><span><b>Strength 7</b>from 46 logged workouts</span></div></div>
<div class="cols">
<section class="card pane"><div class="h">Today’s training <span class="num">planned 18:30</span></div><div style="font:500 26px Alegreya,serif;margin-top:6px">Push day</div><div class="soft" style="margin-bottom:6px">60 min · chest, shoulders, triceps</div>
<div class="ex"><span>Bench press</span><span class="num">4 × 8 · 60 kg</span></div><div class="ex"><span>Overhead press</span><span class="num">3 × 10 · 30 kg</span></div><div class="ex"><span>Incline dumbbell press</span><span class="num">3 × 10 · 18 kg</span></div>
<div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center"><span class="btnp">Start workout</span><span class="soft" style="font-size:14px">Skip with a reason</span></div></section>
<section class="card pane"><div class="h">This week’s routine <span>Mon to Sun</span></div><div class="week">
<div class="day"><div class="d">MON</div><b>Push</b><small class="tick">✓ 58 min</small></div><div class="day"><div class="d">TUE</div><b>Pull</b><small class="tick">✓ 64 min</small></div><div class="day rest"><div class="d">WED</div><b>Rest</b><small>planned</small></div><div class="day today"><div class="d">THU</div><b>Push</b><small>today</small></div><div class="day"><div class="d">FRI</div><b>Legs</b><small>planned</small></div><div class="day"><div class="d">SAT</div><b>Pull</b><small>planned</small></div><div class="day rest"><div class="d">SUN</div><b>Rest</b><small>planned</small></div></div>
<div class="soft" style="font-size:13px;margin-top:12px">Consistency: every planned session done in 6 of the last 8 weeks.</div></section>
<section class="card pane"><div class="h">Records</div><div class="pr"><span>Bench press</span><b class="num">62.5 kg · 2 Nov</b></div><div class="pr"><span>Squat</span><b class="num">90 kg · 14 Nov</b></div>
<div class="h" style="margin-top:14px">Quests here <span class="num">2</span></div><div class="qq"><span class="box"></span><span>Book physio slot<br><small class="soft">Fri</small></span></div><div class="qq"><span class="box"></span><span>Buy a lifting belt<br><small class="soft">Any time</small></span></div></section>
</div>${NAV('')}`));

// 5. Phone
const phoneScene = (night) => scene({ W: 390, H: 700, ox: 250, oy: 110, k: 1.2, night, regionNames: [] });
fs.writeFileSync(path.join(out, 'phone.html'), page('Realm — Phone', `html,body{width:900px;height:900px}
body{background:#1E1C2E;display:flex;gap:56px;justify-content:center;align-items:center}
.phone{width:390px;height:844px;border-radius:44px;overflow:hidden;position:relative;box-shadow:0 0 0 10px #0E0D16,0 0 0 11px #3A3650,0 30px 60px rgba(0,0,0,.5)}
.phone .scene{position:absolute;left:0;top:0}
.status{position:absolute;top:0;left:0;right:0;height:44px;display:flex;justify-content:space-between;align-items:center;padding:0 28px;font:700 14px "Alegreya Sans";color:#fff}
.ph{position:absolute;left:12px;right:12px;top:48px;display:flex;align-items:center;gap:10px;padding:8px 12px}
.em{width:38px;height:38px;border-radius:50%;background:linear-gradient(160deg,#F6D79A,#C08A2E);display:grid;place-items:center;font:700 17px "Alegreya SC";color:#26202C}
.ph h1{font:700 15px "Alegreya SC"}
.next{position:absolute;left:12px;right:12px;bottom:104px;padding:11px 14px;display:flex;gap:12px;align-items:center}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:86px;background:rgba(252,247,236,.96);display:flex;justify-content:space-around;align-items:flex-start;padding-top:10px;box-shadow:0 -6px 20px rgba(20,15,40,.2)}
.tab{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;width:62px;position:relative}
.tab.on{font-weight:700}.tab.on svg{color:var(--gold)}
.fab{width:56px;height:56px;border-radius:50%;background:#26202C;color:#FCF7EC;display:grid;place-items:center;font:400 30px/1 Alegreya;margin-top:-26px;box-shadow:0 0 0 4px rgba(252,247,236,.96),0 6px 14px rgba(0,0,0,.3)}
.tab .seal{position:absolute;right:6px;top:-6px}
.dimp{position:absolute;inset:0;background:rgba(30,22,40,.5)}
.sheet{position:absolute;left:0;right:0;bottom:0;top:130px;background:#F8F0DC;border-radius:16px 16px 0 0;padding:30px 22px 0}
.rl{position:absolute;left:-6px;right:-6px;top:-10px;height:22px;border-radius:11px;background:linear-gradient(180deg,#9A6A3E,#6B4424 60%,#4A2E18)}
.sheet h2{font:500 28px/1.1 Alegreya,serif}.sheet h3{font:700 12px "Alegreya SC";letter-spacing:.05em;color:var(--soft);margin:14px 0 2px}
.r{display:grid;grid-template-columns:22px 44px 1fr;gap:10px;padding:10px 0;border-bottom:1px dashed rgba(60,45,60,.18);align-items:baseline}
.r .box{align-self:center}.r b{font-weight:500;font-size:16.5px}.r small{display:block;font-size:12.5px;color:var(--soft)}.r.done b{text-decoration:line-through;color:var(--soft)}
.notice{margin:10px 0 2px;padding:9px 12px;border-radius:10px;background:rgba(192,138,46,.12);font-size:14px}`,
  (() => {
    const tabs = (on) => `<div class="tabbar"><div class="tab${on === 'map' ? ' on' : ''}">${ico('map', 26)}Map</div><div class="tab${on === 'scroll' ? ' on' : ''}">${ico('scroll', 26)}Scroll</div><div class="fab">+</div><div class="tab">${ico('courier', 26)}<span class="seal">3</span>Courier</div><div class="tab">${ico('char', 26)}Character</div></div>`;
    const hud = `<div class="status"><span>19:52</span><span>●●● ▮</span></div><div class="ph pane"><div class="em">S</div><div style="flex:1"><h1>Your Realm · Level 12</h1><div class="soft" style="font-size:12.5px">2 of 7 quests · Dusk</div></div></div>`;
    return `<div class="phone">${phoneScene(false)}${hud}
<div class="next pane"><span class="box"></span><span style="flex:1"><b style="font-weight:500;font-size:15.5px">Write intro</b><br><small class="soft num"><span class="late">Overdue</span> · 20:15 · Scriptorium</small></span><span class="soft" style="font-size:13px">+3</span></div>${tabs('map')}</div>
<div class="phone">${phoneScene(false)}${hud}<div class="dimp"></div>
<div class="sheet"><div class="rl"></div><h2>Wednesday, 25 Nov</h2><div class="soft num" style="font-size:14px">Four quests remain · dinner at 21:44</div>
<div class="notice"><b>Your route changed.</b> Two quests moved. <u>Review</u></div><h3>Timed</h3>
<div class="r done"><span class="box on"></span><b class="num" style="font-weight:700;font-size:14px">15:00</b><span><b>Group meeting</b><small>Council Chamber</small></span></div>
<div class="r"><span class="box"></span><b class="num" style="font-weight:700;font-size:14px">20:15</b><span><b>Write intro</b><small><span class="late">Overdue</span> · was 19:00 · Scriptorium</small></span></div>
<div class="r"><span class="box"></span><b class="num" style="font-weight:700;font-size:14px">21:44</b><span><b>Dinner</b><small>Healer’s Sanctuary</small></span></div>
<div class="r"><span class="box"></span><b class="num" style="font-weight:700;font-size:14px">22:24</b><span><b>Email supervisor</b><small>was 20:00 · Council Chamber</small></span></div>
<h3>Vows</h3><div class="r" style="border:0"><span class="box on"></span><span></span><span><b>Meditate</b><small>5 of 7 days</small></span></div></div>${tabs('scroll')}</div>`;
  })()));

console.log('ok');
