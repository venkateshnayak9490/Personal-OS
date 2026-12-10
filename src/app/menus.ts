/**
 * The game menus (RPG world, stage R2): each opens an existing page in a menu frame over whatever you're
 * doing, from a single key. The page keeps its own URL; the menu is `?menu=<id>` on the current one,
 * so Back closes it and a link can open it.
 *
 * No Journal key: the diary gets no shortcut (decided with the user).
 */
export interface GameMenu {
  id: string;
  /** The world name, shown over the page's own (plain) title. */
  title: string;
  /** nav.ts key of the page it shows. */
  navKey: string;
  defaultKey: string;
  /** Opens as a place (navigates) instead of a menu over the page. */
  place?: boolean;
}

export const GAME_MENUS: readonly GameMenu[] = [
  { id: 'scroll', title: 'Quest Scroll', navKey: 'dashboard', defaultKey: 'q' },
  { id: 'log', title: 'Quest Log', navKey: 'tasks', defaultKey: 'l' },
  { id: 'courier', title: 'Courier', navKey: 'inbox', defaultKey: 'i' },
  { id: 'satchel', title: 'Satchel', navKey: 'notes', defaultKey: 'b' },
  { id: 'almanac', title: 'Almanac', navKey: 'calendar', defaultKey: 'a' },
  { id: 'character', title: 'Character', navKey: 'analytics', defaultKey: 'c' },
  { id: 'party', title: 'Party', navKey: 'people', defaultKey: 'p' },
  { id: 'candle', title: 'Candle', navKey: 'focus', defaultKey: 'f' },
  { id: 'map', title: 'World map', navKey: 'home', defaultKey: 'm', place: true },
];

/** Menus without a letter key, opened from the game menu (Esc on the map) or a link. */
export interface Panel {
  id: string;
  title: string;
  /** nav.ts key of the page it shows, or 'game' for the game menu itself. */
  navKey: string;
  /** The plain name under the title, when it isn't the page's own. */
  plain?: string;
}

export const PANELS: readonly Panel[] = [
  { id: 'game', title: 'Game menu', navKey: 'game', plain: 'Backup, Lost & Found, settings' },
  { id: 'lost', title: 'Lost & Found', navKey: 'trash' },
  { id: 'sage', title: 'The Sage', navKey: 'sage', plain: 'AI advisor' },
];

/** N (new task) is fixed; the rest of the alphabet can be bound. */
export const RESERVED_KEYS = ['n'];

export type KeyMap = Record<string, string>;

/** The key bound to each menu: your remaps over the defaults. */
export function keyFor(menu: GameMenu, map: KeyMap): string {
  return map[menu.id] ?? menu.defaultKey;
}

/** The menu a pressed key opens, if any. */
export function menuForKey(key: string, map: KeyMap): GameMenu | undefined {
  const k = key.toLowerCase();
  return GAME_MENUS.find((m) => keyFor(m, map) === k);
}

/** Why a key can't be bound to this menu, or null when it can. */
export function keyProblem(menuId: string, key: string, map: KeyMap): string | null {
  const k = key.toLowerCase();
  if (!/^[a-z]$/.test(k)) return 'Use a single letter.';
  if (RESERVED_KEYS.includes(k)) return 'N is for a new task.';
  const taken = GAME_MENUS.find((m) => m.id !== menuId && keyFor(m, map) === k);
  return taken ? `${k.toUpperCase()} already opens ${taken.title}.` : null;
}
