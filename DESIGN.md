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

<!-- impeccable:design-map -->

Name: Personal OS
Colors: primary: ink #26202c; secondary: area-work #4f62a0; tertiary: seal-red #b4442f; neutral: ink-2 #463b4a; primary: accent #26202c; primary: accent-fg #fcf7ec; primary: gold #c08a2e (+45 more in the sidecar)
Fonts: Alegreya Variable (headline, title); Alegreya Sans (body, meta, label, prose)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 6 24px, 8 32px, 10 40px
Radius: xs 3px (area chips, progress), sm 5px (badges), md 8px (inputs, segmented, nav, small buttons), lg 10px (buttons from 768px), xl 12px (phone buttons), 2xl 14px (panels, dialogs), 3xl 18px (phone sheet top, the floating page)
Layout: sidebar 236px (200 to 420px), reading sheet 1040px, wide pages 1600px; from 768px the page is a parchment sheet over the sky (Plain view: no sky, no sheet shadow)
North Star: "The Realm"
Rules:

- The Colour Means Area Rule. Area colour marks which part of life something is in (a chip, a thin rule, a section's header icon) and nothing else.
- The Ink Tick Rule. Done is an ink tick.
- The Ink Key Rule. The primary action stays ink on the sheet (cream on indigo at night).
- The Gold Is Ornament Rule. Gold edges, rims and decorates.
- The Two Faces Rule. Alegreya is for titles only; everything you read in a row or tap is Alegreya Sans.
- The Weight and Rule Rule. Rank comes from face, weight and the rule under a heading, not from more sizes.
- The Tabular Rule. Figures are lining and tabular everywhere.
- The Floating Sheet Rule. The page is one parchment sheet over the world.
- The Plain View Rule. The sky and the sheet's shadow are atmosphere, never information.
  Elevation:
- Sheet: --sheet-shadow
- Key lift: 0 1px 2px rgb(38 32 44 / 0.08)
- Panel: 0 1px 3px rgb(38 32 44 / 0.1), 0 4px 12px -6px rgb(38 32 44 / 0.12)
- Floating: 0 14px 32px -8px rgb(30 24 50 / 0.32)
- Modal: 0 22px 52px -12px rgb(30 24 50 / 0.45)
  Don't:
- Don't use gold for a state, a count, a warning or text.
- Don't use an area colour to mean status, or fill a surface with it.
- Don't fill done items green or let colour alone carry a state.
- Don't put information in the sky or the sheet shadow; Plain view removes both.
- Don't set controls, rows or figure columns in the serif, or add a third title size.
- Don't use backdrop blur or hard offset shadows; shadows are warm, soft and plum-tinted.
- Don't wrap every block in a card or stack panels into a dashboard.
- Don't document or design for the world map, interiors, menus or progression until those stages ship.
  Do:
- Do set page and block titles in Alegreya, and everything else in Alegreya Sans with lining tabular figures.
- (+9 more)
  Not shipped: R2 to R8 (key registry and overlay menus, world map, locations, menus, progression, phone and night polish) in docs/proposals/RPG_WORLD.md; do not describe them as part of this system.
  Full: .impeccable/design-full.md (read a section when you need its detail)
