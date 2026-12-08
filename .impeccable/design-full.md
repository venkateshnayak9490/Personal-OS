---
name: Personal OS
description: Life kept in an indie painted realm, a parchment sheet in ink floating over a dusk sky, with gold for ornament.
colors:
  ink: '#26202c'
  ink-2: '#463b4a'
  muted-plum: '#675b63'
  parchment: '#fcf7ec'
  surface: '#fffcf5'
  surface-sunken: '#f3e9d4'
  surface-raised: '#fffcf5'
  hairline: '#e5d8bd'
  rule-strong: '#8c7e6c'
  accent: '#26202c'
  accent-fg: '#fcf7ec'
  gold: '#c08a2e'
  focus-blue: '#4058a8'
  shell: '#2c3358'
  shell-2: '#414a7a'
  shell-fg: '#ebe6f0'
  shell-muted: '#aaa5c2'
  seal-red: '#b4442f'
  seal-red-fg: '#fcf7ec'
  warning-amber: '#9a5a0c'
  success-teal: '#2c7464'
  info-slate: '#56608a'
  area-work: '#4f62a0'
  area-self: '#557a3c'
  area-personal: '#b0573e'
  area-misc: '#9c7016'
  night-ink: '#f2ead9'
  night-ink-2: '#d6cdbc'
  night-muted: '#a69eb3'
  night-ground: '#141a35'
  night-surface: '#1a2142'
  night-surface-sunken: '#222a4e'
  night-surface-raised: '#232c52'
  night-hairline: '#2e375e'
  night-rule-strong: '#6e7699'
  night-accent: '#f2ead9'
  night-accent-fg: '#141a35'
  night-gold: '#e2b45e'
  night-focus: '#a3b4f4'
  night-shell: '#0b1026'
  night-shell-2: '#1e2648'
  night-shell-fg: '#ddd7e7'
  night-shell-muted: '#918caa'
  night-seal-red: '#f08a6c'
  night-seal-red-fg: '#141a35'
  night-warning: '#ebb05a'
  night-success: '#72c8b1'
  night-info: '#a9b4d6'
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
    textColor: '{colors.muted-plum}'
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
    textColor: '{colors.muted-plum}'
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
    backgroundColor: '{colors.parchment}'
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

Personal OS is becoming an indie painted world: a floating island at dusk, drawn in code, where the owner's areas of life are regions and their modules are buildings. What ships today is only the first stage, R1: the Realm's tokens and type. The page is a cream parchment sheet in plum-black ink. From 768px it floats over a dusk sky with soft corners and a warm, diffuse shadow, like a panel in a calm strategy game. At night the sheet turns deep indigo under a night sky and the ink turns cream. The shell (sidebar on desktop, tab bar on the phone) is the deep dusk at the top of that sky. Gold is the ornament, seal red is danger.

The layouts are the ones the Timetable built, and they still hold. Every task row has its time column ruled in its area colour, the day's periods sit on a time axis, and habits sit in a register where each day is marked, not filled. Pages divide by block heads and rules; bordered panels hold one object or a table. Titles are set in Alegreya, a storybook serif; everything you read and tap is in its sans sibling, Alegreya Sans, with tabular figures. The fantasy lives in the world behind the page; the panels stay calm and readable. Plain view (Settings, General, Appearance, Backdrop) removes the sky and the sheet's shadow and leaves the same app, fully usable.

Motion only answers an action, exits are faster than entrances, and reduced motion is honoured. There is no backdrop blur anywhere.

Not shipped yet, so not part of this system: the key registry and overlay menus (R2), the world map (R3), building interiors (R4), the remaining menus (R5), progression (R6), and the phone, night and polish pass (R7). See `docs/proposals/RPG_WORLD.md`. Record them here only when they ship.

**Key Characteristics:**

- A parchment sheet in ink, floating over a dusk sky from 768px
- Night: indigo panels and cream ink under a night sky
- Alegreya for titles, Alegreya Sans for everything else, tabular figures everywhere
- Soft corners (8px controls, 14px panels, 18px sheets) and warm, diffuse shadows
- Colour means life area; status is a mark or a word first
- Done is an ink tick; the primary action is ink; gold is only ornament
- Plain view always leaves the whole app usable
- Phone targets of at least 44px; denser pointer sizes from 768px

## Colors

Ink on parchment, a dusk-indigo shell, gold for ornament, four region colours that only ever name a part of life, and a small status set led by seal red. Day and night both ship; every role has a night counterpart in the frontmatter.

### Primary

- **Ink** (`ink`): primary text, the 2px rule under every page title, day head and table head, done ticks, progress fills, and the primary button.
- **Dusk Shell** (`shell`, with `shell-2` for the lit row): the sidebar and the phone tab bar. The New task button sits on it in reversed light ink (`shell-fg` ground, `shell` text). The browser's theme colour matches it.
- **Gold** (`gold`): ornament only. Today it edges the current sidebar row (a 1px inset ring at 55%) and, at night, rims the floating sheet at 16%. At about 2.8:1 on parchment it is too faint for text or for a control's outline.

### Secondary

- **Region colours** (`area-work` blue, `area-self` green, `area-personal` terracotta, `area-misc` ochre): the region roofs of the island, deepened to read on parchment. They name which part of life something belongs to: 8px soft-square chips (sidebar sections, habit rows, period blocks, section labels), thin rules (the right rule of a task's time column, a short period's tick, the rule under a section-map head), and a section page's header icon. They never mean status and never fill a surface.

### Tertiary

- **Seal Red** (`seal-red`): overdue (the word and the Overdue day head and its rule), missed, destructive actions, and the now-line.
- **Amber** (`warning-amber`): needs a look; why Save is off.
- **Teal** (`success-teal`): saved, on time, a weekly target met.
- **Slate** (`info-slate`): neutral notices.

### Neutral

- **Parchment** (`parchment`): the page sheet. Task rows sit directly on it.
- **Surface** (`surface`): tables, panels, inputs; a lighter cream than the sheet.
- **Sunken Track** (`surface-sunken`): segmented tracks, row hover, skeletons, period blocks.
- **Raised Surface** (`surface-raised`): menus, sheets, dialogs, the reminder stack.
- **Hairline** (`hairline`) and **Strong Rule** (`rule-strong`): hairlines between rows and around panels; the strong rule under block heads and around inputs and secondary buttons, at 3:1 or more on every ground.
- **Ink 2** (`ink-2`) and **Muted Plum** (`muted-plum`): secondary text, then meta, labels and placeholders.
- **Focus Blue** (`focus-blue`): focus outlines, focused input borders, and text selection at 28%.

### Named Rules

**The Colour Means Area Rule.** Area colour marks which part of life something is in (a chip, a thin rule, a section's header icon) and nothing else. If a colour answers "how is it going", it must be a status colour, paired with a mark or a word.

**The Ink Tick Rule.** Done is an ink tick. Never fill a completed thing with green, and never let a status colour stand alone without its word or mark.

**The Ink Key Rule.** The primary action stays ink on the sheet (cream on indigo at night). It never turns gold or takes an area colour.

**The Gold Is Ornament Rule.** Gold edges, rims and decorates. It never carries a state, a count, a warning or text. If removing the gold would lose information, the design is wrong.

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

The desktop shell is a dusk sidebar (236px by default, resizable from 200 to 420px, a 64px icon rail below 1024px or when collapsed) beside the page. From 768px the page column shows the sky, and the page itself is a parchment sheet inset 1rem from the sky on each side (`width: calc(100% - 2rem)`, at least the viewport height less 2rem). Reading pages are centred at up to 1040px; wide pages (Calendar, lists and boards, Analytics) open to 1600px. Gutters are 16px on the phone and 32px from 768px. Below 768px there is no sky: the page is plain parchment, and a fixed 64px tab bar holds Home, Today, a central New task key, Tasks, More.

Spacing follows a 4px scale: 4 to 6px icon to label, 8 to 12px inside rows, 16px panel padding, 24 to 32px under the page header, 24 to 40px between blocks.

**The task row:** a 64px time column (the time in bold ink; otherwise "Any time", a short day, or "No date" in muted), closed on its right by a 2px rule in the task's area colour, then the check, the title and a meta line. The meta line carries priority, "Overdue", progress and labels, never the date.

**Day groups** set open tasks under day heads (Overdue, Today, Tomorrow, Next 7 days, Later, No date): a block title over a 2px ink rule with a count; the Overdue head and its rule are seal red.

**The time axis** (from 768px): the day's periods on an 08:00 to 21:00 axis with hairline hour rules, 34px lanes, and a 2px seal-red now-line beneath the periods. Items under 75 minutes draw as a thin area-coloured tick. On phones it becomes a ruled list.

**The reminder stack** floats at the bottom right; while open the page reserves its height (`--reminders-h`).

Phone targets are at least 44px (buttons, inputs, segmented keys, calendar buttons); from 768px controls tighten to 28 to 40px.

## Elevation & Depth

Two layers of depth. The world: from 768px the page sheet floats over the sky on a warm, two-part shadow (a tight contact shadow plus a long diffuse one; at night a faint gold rim joins them). The page: inside the sheet, rows and blocks still separate by rules; a panel (Card) sits on a soft small shadow; menus, toasts and the reminder stack take the floating shadow; sheets and dialogs take the modal shadow over a 50% black scrim. Shadows are tinted plum, never neutral grey. Plain view removes the sky and the sheet's shadow; everything inside the sheet keeps its own depth.

### Shadow Vocabulary

- **Sheet** (`--sheet-shadow`, day `0 2px 4px rgb(38 32 44 / 0.1), 0 18px 48px -12px rgb(30 24 50 / 0.45)`): the floating page, from 768px.
- **Key lift** (`0 1px 2px rgb(38 32 44 / 0.08)` with a 1px strong-rule ring): the selected segmented key.
- **Panel** (`0 1px 3px rgb(38 32 44 / 0.1), 0 4px 12px -6px rgb(38 32 44 / 0.12)`): Card panels at rest.
- **Floating** (`0 14px 32px -8px rgb(30 24 50 / 0.32)`): menus, popovers, toasts, the reminder stack.
- **Modal** (`0 22px 52px -12px rgb(30 24 50 / 0.45)`): sheets, dialogs, the command palette.

### Named Rules

**The Floating Sheet Rule.** The page is one parchment sheet over the world. Inside it, separate with a rule first, a panel second, and a strong shadow only when a thing actually floats.

**The Plain View Rule.** The sky and the sheet's shadow are atmosphere, never information. Plain view must always leave a fully usable app: every state, mark and control readable on the page colour alone.

## Shapes

Corners are soft and step with size: 3px on area chips and progress bars (an 8px chip stays a soft square), 5px on badges and skeletons, 8px on inputs, segmented controls, nav rows and small buttons, 10px on buttons from 768px and 12px on phone buttons, 14px on panels, dialogs and centred sheets, 18px on the phone sheet's top and on the floating page. Full circles are kept for the register's "due" ring, avatars, status dots on the shell and the sheet grab handle. Area marks are soft squares or thin rules, never round dots.

Rules stay the main form device inside the sheet: a 2px ink rule under the page title, day heads and table heads; a 1px strong rule under block heads and around inputs; hairlines between rows. A selected item in a two-pane view has a 2px inset ink rail on its left.

## Components

### Buttons

Calm ink-led keys that press in slightly.

- **Shape:** softly rounded (10px from 768px, 12px on the phone; small buttons 8px from 768px).
- **Primary:** ink ground, parchment text, 500 weight; 44px tall on the phone, 40px from 768px. Hover lightens to 88%, press to 80%.
- **Secondary (default):** surface ground, strong-rule border, ink text; hover to the sunken track.
- **Ghost:** no ground, muted text; hover to the sunken track with ink text.
- **Danger:** seal-red ground, parchment text, for destructive confirmations only.
- **Press / Focus:** scale to 0.97 on press (150ms); focus is a 2px focus-blue outline at 2px offset. Disabled drops to 50%.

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
- **Focus:** the border turns focus blue with a 1px focus ring.
- **Error / Disabled:** a seal-red border; disabled at 60%.

### Navigation

- **Sidebar:** dusk indigo, 32px rows at 13.5px in shell text. Hover lights the row to shell-2 at 70%; the current screen is a solid shell-2 row in bold white, edged by a faint gold inset ring. Sections show their area as an 8px soft-square chip. New task is a reversed light key at the top.
- **Phone tab bar:** solid dusk indigo, 64px, no blur; the current tab is white, others shell-muted.
- **Page header:** the Alegreya title over its 2px ink rule; only a section page shows an icon, in its area colour.

### Sheets, dialogs and menus

Bottom sheets on the phone (18px top corners, grab handle, rising 340ms) become a centred 14px dialog or a right side panel from 768px. Menus are raised surfaces with the floating shadow; destructive items are seal-red text.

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
- **Do** keep the primary action ink, and keep gold to edges, rims and ornament.
- **Do** check every screen in Plain view, by day and by night; it must work without the sky.
- **Do** keep phone targets at 44px or more, and let controls tighten only from 768px.
- **Do** animate only in answer to an action, with exits faster than entrances, and respect reduced motion.

### Don't:

- **Don't** use gold for a state, a count, a warning or text.
- **Don't** use an area colour to mean status, or fill a surface with it.
- **Don't** fill done items green or let colour alone carry a state.
- **Don't** put information in the sky or the sheet shadow; Plain view removes both.
- **Don't** set controls, rows or figure columns in the serif, or add a third title size.
- **Don't** use backdrop blur or hard offset shadows; shadows are warm, soft and plum-tinted.
- **Don't** wrap every block in a card or stack panels into a dashboard.
- **Don't** document or design for the world map, interiors, menus or progression until those stages ship.
