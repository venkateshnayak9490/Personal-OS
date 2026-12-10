---
version: 1
slug: 'src-app-appshell-tsx'
primary_target: 'src/app/AppShell.tsx'
related_targets:
  [
    'src/index.css',
    'src/components/ui.tsx',
    'src/pages/DashboardPage.tsx',
    'src/pages/HomePage.tsx',
    'src/pages/TasksPage.tsx',
    'src/pages/HabitsPage.tsx',
  ]
---

# App shell and daily screens

**Scope:** the whole app UI (shell, Today, Home, Tasks, Habits, then sections and the other screens).
**Mode:** Operate.

**Audience and task:** the owner, every day, on a desktop and an Android phone. Open the app, see today's work, check in, capture tasks, tick habits.

**Constraints:**

- no behaviour or data changes
- decisions of 2026-11-19 hold
- colour means area
- 44 px phone targets
- no backdrop blur
- motion only on action

**Chosen:** Direction B, Realm (an indie painted diorama), on 2026-11-26. Stage R1 shipped tokens and type only; layouts and features did not change. It replaced Direction A, Timetable (2026-11-20).

- **Proposal:** `docs/proposals/RPG_WORLD.md` (section 4a; stages in section 10)
- **Sketches:** `docs/proposals/sketches-rpg/`, `.impeccable/mocks/diorama/`

**Unresolved:**

- stages R2 to R8 (key registry and overlay menus, world map, locations, menus, progression, phone and night polish) are not shipped
- the rule for timetable items under 45 minutes

## Direction contract

THESIS: Life kept in a calm, painted realm: a floating island in a sea-glass morning (deep tide at night) where areas of life are regions. The page is a mint-white sheet in deep-teal ink that floats over the sky; the fantasy lives in the world, the panels stay calm and readable. Every item still has a period and an area, and habits are marked, not filled.

OWN-WORLD:

- **Ground and ink (Tidewater, light by default):** a mint-white sheet `#f6fbf9` with deep-teal ink `#0f2d2b`; at night deep tide-teal panels `#0b1d1e` with mint-white text `#e4f3ee`.
- **Sky:** a morning gradient from sea-glass `#9fd8ce` to warm sand `#f5f2e6` with an apricot glow by day, a deep-sea sky `#041011` to `#113131` in dark; from 768px the sheet floats over it with 18 px corners and a diffuse teal-tinted shadow.
- **Plain view:** Settings > General > Appearance > Backdrop. It removes the sky and the sheet shadow and must leave a fully usable app.
- **Shell:** a pale mint sidebar and tab bar, `#e2f2ed` with a soft sheen (night `#061415`).
- **Ornament:** apricot `#d08a55` (token `--gold`), never a state; the current sidebar row has a faint apricot inset ring.
- **Rules and panels:** block heads over rules divide a page; panels (14 px corners, soft shadow) hold one object or a table.
- **Radii:** soft: 8 px controls, 10 to 12 px buttons, 14 px panels, 18 px sheets.
- **Type:** Alegreya for page and block titles; Alegreya Sans for everything else, with lining tabular figures.
- **Area colours:** the region roofs, deep enough for the mint sheet; they mark area only (period rules, soft-square chips, map heads).
- **Status:** done is an ink tick; danger is seal red `#b03f2b`; the primary action is deep teal `#0b6e66` (mint `#7ddcc3` at night).

STORY: The owner opens Today and reads the day as periods: what is timed, what is any time, what is late. They check in on Home in one table, and mark habits in a register without guessing what a colour means. Around the page, the realm sets the mood without carrying any information.

FIRST VIEWPORT:

- **Sidebar:** the pale mint sidebar on the left (236 px), with New task at the top.
- **Page:** a mint-white sheet over the sky, up to 1040 px, with a 24 px Alegreya H1 over a 2 px rule.
- **Home:**
  - the check-in table first
  - next up as ruled rows
  - the day's timetable on a 08–21 axis with a seal-red now-line
  - then the ruled section map
- **Tasks:** a time column whose right rule carries the area colour.
- **Primary action:** New task in the sidebar, and ＋ in the phone tab bar.
- **Signature:** the floating mint sheet over the sky; the time axis and the register stay.

FORM: an indie painted diorama (Townscaper, Dorfromantik, Islanders family; nothing copied), Direction B of `docs/proposals/RPG_WORLD.md`, with the Timetable's layouts carried over.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
