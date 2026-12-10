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

<!-- impeccable:design-map -->

Name: Personal OS
Colors: primary: ink #0f2d2b; secondary: area-work #4a5fa3; tertiary: seal-red #b03f2b; neutral: ink-2 #2a4946; primary: accent #0b6e66; primary: accent-fg #f3fffb; primary: gold (apricot) #d08a55 (+49 more in the sidecar)
Fonts: Alegreya Variable (headline, title); Alegreya Sans (body, meta, label, prose)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 6 24px, 8 32px, 10 40px
Radius: xs 3px (area chips, progress), sm 5px (badges), md 8px (inputs, segmented, nav, small buttons), lg 10px (buttons from 768px), xl 12px (phone buttons), 2xl 14px (panels, dialogs), 3xl 18px (phone sheet top, the floating page)
Layout: sidebar 236px (200 to 420px), reading sheet 1040px, wide pages 1600px; light theme by default; from 768px the page is a mint-white sheet over a sea-glass-to-sand morning sky (Plain view: no sky, no sheet shadow)
North Star: "The Realm"
Rules:

- The Colour Means Area Rule. Area colour marks which part of life something is in (a chip, a thin rule, a section's header icon) and nothing else.
- The Ink Tick Rule. Done is an ink tick.
- The Ink Key Rule. The primary action is deep teal on the sheet (mint with deep-teal text at night).
- The Apricot Is Ornament Rule. Apricot (the `gold` token) edges and decorates.
- The Two Faces Rule. Alegreya is for titles only; everything you read in a row or tap is Alegreya Sans.
- The Weight and Rule Rule. Rank comes from face, weight and the rule under a heading, not from more sizes.
- The Tabular Rule. Figures are lining and tabular everywhere.
- The Floating Sheet Rule. The page is one mint sheet over the world.
- The Plain View Rule. The sky and the sheet's shadow are atmosphere, never information.
  Elevation:
- Sheet: --sheet-shadow
- Key lift: 0 1px 2px rgb(12 52 48 / 0.07)
- Panel: 0 1px 3px rgb(12 52 48 / 0.08), 0 4px 12px -6px rgb(12 52 48 / 0.12)
- Floating: 0 14px 32px -8px rgb(8 48 44 / 0.28)
- Modal: 0 22px 52px -12px rgb(8 48 44 / 0.4), over the tide scrim rgb(4 32 30 / 0.42)
  Don't:
- Don't use apricot (the `gold` token) for a state, a count, a warning or text.
- Don't use an area colour to mean status, or fill a surface with it.
- Don't fill done items green or let colour alone carry a state.
- Don't put information in the sky or the sheet shadow; Plain view removes both.
- Don't set controls, rows or figure columns in the serif, or add a third title size.
- Don't use backdrop blur or hard offset shadows; shadows are soft, diffuse and teal-tinted, and scrims are tide water, never plain black.
- Don't wrap every block in a card or stack panels into a dashboard.
- Don't document or design for the world map, interiors, menus or progression until those stages ship.
  Do:
- Do set page and block titles in Alegreya, and everything else in Alegreya Sans with lining tabular figures.
- (+9 more)
  Not shipped: R2 to R8 (key registry and overlay menus, world map, locations, menus, progression, phone and night polish) in docs/proposals/RPG_WORLD.md; do not describe them as part of this system.
  Full: .impeccable/design-full.md (read a section when you need its detail)
