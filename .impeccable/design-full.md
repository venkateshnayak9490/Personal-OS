---
name: Personal OS
description: Life kept in an indie painted realm, a mint-white sheet in deep-teal ink floating over a sea-glass morning sky, with apricot for ornament.
colors:
  ink: '#0f2d2b'
  ink-2: '#2a4946'
  muted-teal: '#4c6b67'
  mint-sheet: '#f6fbf9'
  surface: '#ffffff'
  surface-sunken: '#e6f3ef'
  surface-raised: '#ffffff'
  hairline: '#d3e6e0'
  rule-strong: '#6a8b85'
  accent: '#0b6e66'
  accent-fg: '#f3fffb'
  gold: '#d08a55'
  focus-teal: '#0a7f8c'
  shell: '#e2f2ed'
  shell-2: '#cde8e0'
  shell-fg: '#173b37'
  shell-muted: '#466762'
  shell-strong: '#062420'
  scrim: 'rgb(4 32 30 / 0.42)'
  seal-red: '#b03f2b'
  seal-red-fg: '#fff8f4'
  warning-amber: '#94570b'
  success-green: '#2b7a45'
  info-blue: '#3a6890'
  area-work: '#4a5fa3'
  area-self: '#4f7a37'
  area-personal: '#b0533a'
  area-misc: '#8f6610'
  night-ink: '#e4f3ee'
  night-ink-2: '#c0d9d3'
  night-muted: '#8eb0aa'
  night-ground: '#0b1d1e'
  night-surface: '#102526'
  night-surface-sunken: '#163030'
  night-surface-raised: '#193535'
  night-hairline: '#234140'
  night-rule-strong: '#5e8784'
  night-accent: '#7ddcc3'
  night-accent-fg: '#062120'
  night-gold: '#e6ac78'
  night-focus: '#86e0dc'
  night-shell: '#061415'
  night-shell-2: '#133031'
  night-shell-fg: '#d3ebe5'
  night-shell-muted: '#86a9a3'
  night-shell-strong: '#ffffff'
  night-scrim: 'rgb(1 10 10 / 0.6)'
  night-seal-red: '#f08a6c'
  night-seal-red-fg: '#0b1d1e'
  night-warning: '#ebb05a'
  night-success: '#8bd49c'
  night-info: '#9cc4e2'
  night-area-work: '#9cadea'
  night-area-self: '#a8cc89'
  night-area-personal: '#ec9d83'
  night-area-misc: '#e6be6a'
typography:
  headline:
    fontFamily: 'Alegreya Variable, Alegreya, Georgia, serif'
    fontSize: '1.5rem'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '-0.01em'
  title:
    fontFamily: 'Alegreya Variable, Alegreya, Georgia, serif'
    fontSize: '0.9375rem'
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: 'Alegreya Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: 'lnum, tnum'
  meta:
    fontFamily: 'Alegreya Sans, ui-sans-serif, system-ui, sans-serif'
    fontSize: '12.5px'
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: 'lnum, tnum'
  label:
    fontFamily: 'Alegreya Sans, ui-sans-serif, system-ui, sans-serif'
    fontSize: '11.5px'
    fontWeight: 700
    lineHeight: 1
  prose:
    fontFamily: 'Alegreya Sans, ui-sans-serif, system-ui, sans-serif'
    fontSize: '15px'
    fontWeight: 400
    lineHeight: 1.65
rounded:
  xs: '3px'
  sm: '5px'
  md: '8px'
  lg: '10px'
  xl: '12px'
  2xl: '14px'
  3xl: '18px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '6': '24px'
  '8': '32px'
  '10': '40px'
components:
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-fg}'
    typography: '{typography.body}'
    rounded: '{rounded.lg}'
    padding: '0 16px'
    height: '40px'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    padding: '0 16px'
    height: '40px'
  button-secondary-hover:
    backgroundColor: '{colors.surface-sunken}'
  button-ghost:
    textColor: '{colors.muted-teal}'
    rounded: '{rounded.md}'
    padding: '0 10px'
    height: '32px'
  button-ghost-hover:
    backgroundColor: '{colors.surface-sunken}'
    textColor: '{colors.ink}'
  button-danger:
    backgroundColor: '{colors.seal-red}'
    textColor: '{colors.seal-red-fg}'
    rounded: '{rounded.lg}'
    padding: '0 16px'
    height: '40px'
  input:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    padding: '0 12px'
    height: '40px'
  badge:
    textColor: '{colors.muted-teal}'
    typography: '{typography.label}'
    rounded: '{rounded.sm}'
    padding: '0 6px'
    height: '20px'
  segmented-track:
    backgroundColor: '{colors.surface-sunken}'
    rounded: '{rounded.md}'
    padding: '2px'
  segmented-on:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    height: '28px'
  nav-item:
    textColor: '{colors.shell-fg}'
    rounded: '{rounded.md}'
    padding: '0 10px'
    height: '32px'
  nav-item-active:
    backgroundColor: '{colors.shell-2}'
    textColor: '{colors.surface}'
  panel:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.2xl}'
    padding: '16px'
  sheet:
    backgroundColor: '{colors.mint-sheet}'
    rounded: '{rounded.3xl}'
    padding: '32px'
  time-cell:
    textColor: '{colors.ink}'
    typography: '{typography.meta}'
    width: '64px'
---

# Design System: Personal OS

## Overview

**Creative North Star: "The Realm"**

Personal OS is becoming an indie painted world: a floating island, drawn in code, where the owner's areas of life are regions and their modules are buildings. What ships today is only the first stage, R1: the Realm's tokens and type. The palette is Tidewater, and light is the default theme. By day the page is a mint-white sheet in deep-teal ink. From 768px it floats over a morning sky that runs from sea-glass at the top to warm sand at the horizon, with a soft apricot glow low on the right, on soft corners and a diffuse, teal-tinted shadow, like a panel in a calm strategy game. The shell (sidebar on desktop, tab bar on the phone) is pale mint with a faint sheen. The primary action is deep teal, apricot is the ornament, seal red is danger. At night the world turns to deep tide water: a dark teal sheet with mint-white text, a mint key, and a faint mint rim around the sheet under a deep-sea sky.

The layouts are the ones the Timetable built, and they still hold. Every task row has its time column ruled in its area colour, the day's periods sit on a time axis, and habits sit in a register where each day is marked, not filled. Pages divide by block heads and rules; bordered panels hold one object or a table. Titles are set in Alegreya, a storybook serif; everything you read and tap is in its sans sibling, Alegreya Sans, with tabular figures. The fantasy lives in the world behind the page; the panels stay calm and readable. Plain view (Settings, General, Appearance, Backdrop) removes the sky and the sheet's shadow and leaves the same app, fully usable.

Motion only answers an action, exits are faster than entrances, and reduced motion is honoured. There is no backdrop blur anywhere.

Not shipped yet, so not part of this system: the key registry and overlay menus (R2), the world map (R3), building interiors (R4), the remaining menus (R5), progression (R6), and the phone, night and polish pass (R7). See `docs/proposals/RPG_WORLD.md`. Record them here only when they ship.

**Key Characteristics:**

- A mint-white sheet in deep-teal ink, floating over a sea-glass-to-sand morning sky from 768px; light is the default
- Night: deep tide-teal panels and mint-white text under a deep-sea sky
- Alegreya for titles, Alegreya Sans for everything else, tabular figures everywhere
- Soft corners (8px controls, 14px panels, 18px sheets) and diffuse, teal-tinted shadows
- Colour means life area; status is a mark or a word first
- Done is an ink tick; the primary action is deep teal (mint at night); apricot is only ornament
- Plain view always leaves the whole app usable
- Phone targets of at least 44px; denser pointer sizes from 768px

## Colors

Tidewater: deep-teal ink on a mint-white sheet, a pale mint shell, a deep-teal key, apricot for ornament, four region colours that only ever name a part of life, and a small status set led by seal red. Light is the default theme; night is deep tide teal, and every role has a night counterpart in the frontmatter. Every text pair is checked to WCAG AA.

### Primary

- **Deep Teal Ink** (`ink`): primary text, the 2px rule under every page title, day head and table head, done ticks and progress fills.
- **Deep Teal Key** (`accent`, text `accent-fg`): the primary action. Primary buttons, and the New task key at the top of the sidebar and in the centre of the phone tab bar. At night it turns mint (`night-accent`) with deep-teal text.
- **Pale Mint Shell** (`shell`, with `shell-2` for the lit row, `shell-fg` for text, `shell-muted` for labels and idle icons, and `shell-strong` for the current row, the wordmark and hovered items): the sidebar and the phone tab bar. The sidebar lays a soft vertical sheen over the shell (`--shell-sheen`). The browser's theme colour matches the shell. At night the shell is the deepest tide teal and `shell-strong` is white.
- **Apricot** (`gold`; the token keeps its old name): ornament only, teal's complement. It edges the current sidebar row (a 1px inset ring at 55%) and marks a menu's title with a small diamond. It is too faint on the sheet for text or for a control's outline.

### Secondary

- **Region colours** (`area-work` blue, `area-self` green, `area-personal` terracotta, `area-misc` ochre): the region roofs of the island, deep enough to read on the mint sheet. They name which part of life something belongs to: 8px soft-square chips (sidebar sections, habit rows, period blocks, section labels), thin rules (the right rule of a task's time column, a short period's tick, the rule under a section-map head), and a section page's header icon. They never mean status and never fill a surface.

### Tertiary

- **Seal Red** (`seal-red`): overdue (the word and the Overdue day head and its rule), missed, destructive actions, and the now-line.
- **Amber** (`warning-amber`): needs a look; why Save is off.
- **Leaf Green** (`success-green`): saved, on time, a weekly target met. Green rather than teal, so success never reads as the primary key.
- **Harbour Blue** (`info-blue`): neutral notices.

### Neutral

- **Mint-White Sheet** (`mint-sheet`): the page sheet. Task rows sit directly on it.
- **Surface** (`surface`): tables, panels, inputs; pure white, a step brighter than the sheet.
- **Sunken Mint** (`surface-sunken`): segmented tracks, row hover, skeletons, period blocks.
- **Raised Surface** (`surface-raised`): menus, sheets, dialogs, the reminder stack.
- **Hairline** (`hairline`) and **Strong Rule** (`rule-strong`): hairlines between rows and around panels; the strong rule under block heads and around inputs and secondary buttons, at 3:1 or more on every ground.
- **Ink 2** (`ink-2`) and **Muted Teal** (`muted-teal`): secondary text, then meta, labels and placeholders.
- **Focus Teal** (`focus-teal`): focus outlines, focused input borders, and text selection at 28%.
- **Tide Scrim** (`scrim`): behind sheets, dialogs and the command palette; deep tide water, never plain black.

### Named Rules

**The Colour Means Area Rule.** Area colour marks which part of life something is in (a chip, a thin rule, a section's header icon) and nothing else. If a colour answers "how is it going", it must be a status colour, paired with a mark or a word.

**The Ink Tick Rule.** Done is an ink tick. Never fill a completed thing with green, and never let a status colour stand alone without its word or mark.

**The Ink Key Rule.** The primary action is deep teal on the sheet (mint with deep-teal text at night): every primary button and the New task key in the sidebar and the phone tab bar. It never turns apricot or takes an area colour.

**The Apricot Is Ornament Rule.** Apricot (the `gold` token, which keeps its old name) edges and decorates: the current sidebar row's inset ring, the small diamond before a menu title. It never carries a state, a count, a warning or text. If removing the apricot would lose information, the design is wrong.

## Typography

**Display Font:** Alegreya Variable (self-hosted, with Georgia and serif fallbacks), for page and block titles and prose-page headings
**Body Font:** Alegreya Sans (self-hosted at 400, 400 italic, 500 and 700, with ui-sans-serif and system-ui fallbacks)

**Character:** a storybook serif over its own humanist sans, like the title page and body of a well-set game manual. The body carries `font-size-adjust: 0.5`, so Alegreya's small x-height keeps the reading size of the old sans, and lining tabular figures, so times, dates and counts line up.

### Hierarchy

- **Headline** (Alegreya 700, 24px, 1.2, -0.01em): the page title, over a 2px ink rule. One per screen. The subtitle sits below the rule in muted body text.
- **Title** (Alegreya 700, 15px desktop / 16px phone, 1.4): block heads, day heads, sheet and confirm titles. There is no separate dialog size.
- **Body** (Alegreya Sans 400 to 500, 14px desktop / 15px phone, about 1.45): rows, descriptions, controls.
- **Meta** (400, 12.5px desktop / 13px phone, 1.4): the line under a title or row, the task time column, hour labels.
- **Label** (700, 11.5px): badge text. Fixed-height controls use 11px.
- **Prose** (400, 15px, 1.65): Journal, Notes and pages, at 70 to 75ch; their headings are Alegreya.

### Named Rules

**The Two Faces Rule.** Alegreya is for titles only; everything you read in a row or tap is Alegreya Sans. Never set a control, a figure column or body text in the serif.

**The Weight and Rule Rule.** Rank comes from face, weight and the rule under a heading, not from more sizes. There are two title sizes, page and block; dialogs use the block size.

**The Tabular Rule.** Figures are lining and tabular everywhere. Never switch a time or count column to proportional or old-style figures.

## Layout

The desktop shell is a pale mint sidebar (236px by default, resizable from 200 to 420px, a 64px icon rail below 1024px or when collapsed) beside the page. From 768px the page column shows the sky, and the page itself is a mint-white sheet inset 1rem from the sky on each side (`width: calc(100% - 2rem)`, at least the viewport height less 2rem). Reading pages are centred at up to 1040px; wide pages (Calendar, lists and boards, Analytics) open to 1600px. Gutters are 16px on the phone and 32px from 768px. Below 768px there is no sky: the page is the plain mint sheet, and a fixed 64px tab bar holds Home, Today, a central New task key, Tasks, More.

Spacing follows a 4px scale: 4 to 6px icon to label, 8 to 12px inside rows, 16px panel padding, 24 to 32px under the page header, 24 to 40px between blocks.

**The task row:** a 64px time column (the time in bold ink; otherwise "Any time", a short day, or "No date" in muted), closed on its right by a 2px rule in the task's area colour, then the check, the title and a meta line. The meta line carries priority, "Overdue", progress and labels, never the date.

**Day groups** set open tasks under day heads (Overdue, Today, Tomorrow, Next 7 days, Later, No date): a block title over a 2px ink rule with a count; the Overdue head and its rule are seal red.

**The time axis** (from 768px): the day's periods on an 08:00 to 21:00 axis with hairline hour rules, 34px lanes, and a 2px seal-red now-line beneath the periods. Items under 75 minutes draw as a thin area-coloured tick. On phones it becomes a ruled list.

**The reminder stack** floats at the bottom right; while open the page reserves its height (`--reminders-h`).

Phone targets are at least 44px (buttons, inputs, segmented keys, calendar buttons); from 768px controls tighten to 28 to 40px.

## Elevation & Depth

Two layers of depth. The world: from 768px the page sheet floats over the sky on a two-part, teal-tinted shadow (a tight contact shadow plus a long diffuse one; at night a faint mint rim joins them). The page: inside the sheet, rows and blocks still separate by rules; a panel (Card) sits on a soft small shadow; menus, toasts and the reminder stack take the floating shadow; sheets and dialogs take the modal shadow over the tide scrim. Shadows are tinted deep teal, never neutral grey. Plain view removes the sky and the sheet's shadow; everything inside the sheet keeps its own depth.

### Shadow Vocabulary

- **Sheet** (`--sheet-shadow`, day `0 2px 4px rgb(12 52 48 / 0.06), 0 18px 48px -12px rgb(10 70 62 / 0.3)`): the floating page, from 768px.
- **Key lift** (`0 1px 2px rgb(12 52 48 / 0.07)`): the selected segmented key (with a 1px strong-rule ring) and the sidebar New task key.
- **Panel** (`0 1px 3px rgb(12 52 48 / 0.08), 0 4px 12px -6px rgb(12 52 48 / 0.12)`): Card panels at rest; the tab bar's New task key.
- **Floating** (`0 14px 32px -8px rgb(8 48 44 / 0.28)`): menus, popovers, toasts (tinted `rgb(4 32 30 / 0.3)`), the reminder stack.
- **Modal** (`0 22px 52px -12px rgb(8 48 44 / 0.4)`): sheets, dialogs, the command palette.

### Named Rules

**The Floating Sheet Rule.** The page is one mint sheet over the world. Inside it, separate with a rule first, a panel second, and a strong shadow only when a thing actually floats.

**The Plain View Rule.** The sky and the sheet's shadow are atmosphere, never information. Plain view must always leave a fully usable app: every state, mark and control readable on the page colour alone.

## Shapes

Corners are soft and step with size: 3px on area chips and progress bars (an 8px chip stays a soft square), 5px on badges and skeletons, 8px on inputs, segmented controls, nav rows and small buttons, 10px on buttons from 768px and 12px on phone buttons, 14px on panels, dialogs and centred sheets, 18px on the phone sheet's top and on the floating page. Full circles are kept for the register's "due" ring, avatars, status dots on the shell and the sheet grab handle. Area marks are soft squares or thin rules, never round dots.

Rules stay the main form device inside the sheet: a 2px ink rule under the page title, day heads and table heads; a 1px strong rule under block heads and around inputs; hairlines between rows. A selected item in a two-pane view has a 2px inset ink rail on its left.

## Components

### Buttons

Calm keys led by one deep-teal action, pressing in slightly.

- **Shape:** softly rounded (10px from 768px, 12px on the phone; small buttons 8px from 768px).
- **Primary:** deep-teal ground, near-white text, 500 weight (mint ground, deep-teal text at night); 44px tall on the phone, 40px from 768px. Hover lightens to 88%, press to 80%.
- **Secondary (default):** surface ground, strong-rule border, ink text; hover to the sunken track.
- **Ghost:** no ground, muted text; hover to the sunken track with ink text.
- **Danger:** seal-red ground, warm white text, for destructive confirmations only.
- **Press / Focus:** scale to 0.97 on press (150ms); focus is a 2px focus-teal outline at 2px offset. Disabled drops to 50%.

### Badges

Outlined, never filled: 20px tall, 5px corners, 11.5px bold. The word carries the meaning ("Overdue", "Private"); status tones colour the text and the border at 50%.

### Segmented control

Every pick-one switch, the new Backdrop setting (Realm / Plain) included. A sunken track with 2px padding and 8px corners; the selected key is a surface key with a strong-rule ring and the key lift. Keys are 44px on the phone and 28px from 768px.

### Panels and tables

- **Corner Style:** 14px.
- **Background:** surface, hairline border, the panel shadow.
- **Internal Padding:** 16px.
- **Use:** one object or a table (the schedule axis, the check-in, the section map, the habit register, a form). Never to wrap each block on a page.

### Block header, day head and nudges

A block title in Alegreya over a 1px strong rule, with an optional muted count and a right-hand action. A day head is the same title over a 2px ink rule (seal red for Overdue). Nudges (setup, backup, new week, priorities) are ruled blocks or a band between two strong rules, not boxes.

### Inputs / Fields

- **Style:** surface ground, strong-rule border, 8px corners, 44px on the phone and 40px from 768px. Selects draw their own 14px chevron.
- **Focus:** the border turns focus teal with a 1px focus ring.
- **Error / Disabled:** a seal-red border; disabled at 60%.

### Navigation

- **Sidebar:** pale mint under the shell sheen, 32px rows at 13.5px in shell text. Hover lights the row to shell-2 at 70% with shell-strong text; the current screen is a solid shell-2 row in bold shell-strong, edged by a faint apricot inset ring. Sections show their area as an 8px soft-square chip. New task is the deep-teal key at the top, with the key lift.
- **Phone tab bar:** solid pale mint, 64px, no blur; the current tab is deep teal, others shell-muted; the central New task key is deep teal with the panel shadow.
- **Page header:** the Alegreya title over its 2px ink rule; only a section page shows an icon, in its area colour.

### Sheets, dialogs and menus

Bottom sheets on the phone (18px top corners, grab handle, rising 340ms) become a centred 14px dialog or a right side panel from 768px. Overlays sit on the tide scrim. Menus are raised surfaces with the floating shadow; destructive items are seal-red text.

### The register (signature)

The habit register is a table: a strong-ruled head row of days, then a ruled row per habit with a cell per day. Each state has its own shape: done an ink tick, skipped "S" and rest "R" in muted, missed an en dash in seal red, due a small muted ring, nothing blank. A key under the table shows every mark.

### Motion

Sheets rise 340ms (side panel 320ms) and leave in 180ms; dialogs and menus settle from 97% in 220ms and leave in 120ms; the scrim fades 200 / 150ms; a task check pops in 260ms; toasts rise 6px in 240ms. Entrances use `cubic-bezier(0.16, 1, 0.3, 1)`, exits ease-in. Nothing animates on load or scroll; the sky is still.

## Do's and Don'ts

### Do:

- **Do** set page and block titles in Alegreya, and everything else in Alegreya Sans with lining tabular figures.
- **Do** put every page title and day head over a 2px ink rule, and every other block title over a 1px strong rule.
- **Do** divide a page with rules and block headers; keep 14px panels for a single object or a table.
- **Do** give every task row its time column, closed by a rule in its area colour.
- **Do** show area with a soft-square chip or a thin rule, and status with a mark or word first.
- **Do** mark done with the ink tick, and give every register state its own shape.
- **Do** keep the primary action deep teal (mint at night), and keep apricot to edges and ornament.
- **Do** check every screen in Plain view, by day and by night; it must work without the sky.
- **Do** keep phone targets at 44px or more, and let controls tighten only from 768px.
- **Do** animate only in answer to an action, with exits faster than entrances, and respect reduced motion.

### Don't:

- **Don't** use apricot (the `gold` token) for a state, a count, a warning or text.
- **Don't** use an area colour to mean status, or fill a surface with it.
- **Don't** fill done items green or let colour alone carry a state.
- **Don't** put information in the sky or the sheet shadow; Plain view removes both.
- **Don't** set controls, rows or figure columns in the serif, or add a third title size.
- **Don't** use backdrop blur or hard offset shadows; shadows are soft, diffuse and teal-tinted, and scrims are tide water, never plain black.
- **Don't** wrap every block in a card or stack panels into a dashboard.
- **Don't** document or design for the world map, interiors, menus or progression until those stages ship.
