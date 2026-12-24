/**
 * Single-letter keys that jump to a page (desktop). Remap them in Settings → General → Keys.
 * No Journal key: the diary gets no shortcut (decided with the user).
 */
export interface Shortcut {
  /** nav.ts key of the page it opens. */
  navKey: string;
  defaultKey: string;
}

export const SHORTCUTS: readonly Shortcut[] = [
  { navKey: 'dashboard', defaultKey: 't' },
  { navKey: 'home', defaultKey: 'h' },
  { navKey: 'tasks', defaultKey: 'l' },
  { navKey: 'inbox', defaultKey: 'i' },
  { navKey: 'calendar', defaultKey: 'c' },
  { navKey: 'notes', defaultKey: 'b' },
  { navKey: 'people', defaultKey: 'p' },
  { navKey: 'focus', defaultKey: 'f' },
  { navKey: 'analytics', defaultKey: 's' },
];

/** N (new task) is fixed; the rest of the alphabet can be bound. */
export const RESERVED_KEYS = ['n'];

/** Keys you changed on this device: nav key -> letter. */
export type KeyMap = Record<string, string>;

/** The key bound to a page: your remap over the default. */
export function keyFor(s: Shortcut, map: KeyMap): string {
  return map[s.navKey] ?? s.defaultKey;
}

/** The page a pressed key opens, if any. */
export function shortcutForKey(key: string, map: KeyMap): Shortcut | undefined {
  const k = key.toLowerCase();
  return SHORTCUTS.find((s) => keyFor(s, map) === k);
}

/** Why a key can't be bound to this page, or null when it can. */
export function keyProblem(navKey: string, key: string, map: KeyMap): string | null {
  const k = key.toLowerCase();
  if (!/^[a-z]$/.test(k)) return 'Use a single letter.';
  if (RESERVED_KEYS.includes(k)) return 'N is for a new task.';
  const taken = SHORTCUTS.some((s) => s.navKey !== navKey && keyFor(s, map) === k);
  return taken ? `${k.toUpperCase()} is already used for another page.` : null;
}
